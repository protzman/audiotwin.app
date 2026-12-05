/**
 * Server-side twin matching (admin SDK, so security rules don't apply here).
 * See docs/twin-server-matching-plan.md.
 *
 * twinProfiles/{uid}   client-written plain slide values (see TwinProfile); server fields:
 *                      artistKeys, processedAt, matchedAt.
 * pairs/{id}           the old hashed cards; server field artistKeys (search), set on create and
 *                      by the one-off backfill (backfill-twin.ts).
 * twinMeta/config      { joins: boolean }. Missing or true = live. false = dry run: would-be
 *                      matches are only logged, nothing is joined and no hashes are dropped.
 *                      Server-only (no rules match it, so clients are refused).
 * twinMeta/_sweep      the weekly sweep's cursor.
 *
 * A match joins two existing waiting pairs into one: /me and /chat follow users.pairKey, so the
 * chat opens with no client change. Every step is safe to repeat (triggers retry).
 */
import {
  FieldValue,
  type DocumentData,
  type DocumentSnapshot,
  type Firestore,
  type Timestamp,
} from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import {
  matchesOldPair,
  twinArtistKeys,
  twinCompatible,
  type OldPair,
  type TwinProfile,
} from "../../src/lib/match/server";

const CANDIDATE_LIMIT = 50;
const profileRef = (db: Firestore, uid: string) => db.doc(`twinProfiles/${uid}`);
const userRef = (db: Firestore, uid: string) => db.doc(`users/${uid}`);
const pairRef = (db: Firestore, id: string) => db.doc(`pairs/${id}`);

/** Joins are live unless an admin sets twinMeta/config.joins = false (the kill switch). */
async function joinsEnabled(db: Firestore) {
  return (await db.doc("twinMeta/config").get()).get("joins") !== false;
}

const asProfile = (d: DocumentData): TwinProfile => ({
  artistA: d.artistA,
  artistB: d.artistB,
  listeningDecade: d.listeningDecade,
  topGenre: d.topGenre ?? "",
  selfAge: d.selfAge,
  selfStarSign: d.selfStarSign,
  selfCity: d.selfCity,
  twinAge: d.twinAge,
  twinStarSign: d.twinStarSign,
  twinCity: d.twinCity,
});

/**
 * My waiting pair, if I can still be matched: a users doc with role A whose pair is waiting with
 * me as its creator. Active or blocked pairs, "conflict" cards and missing cards return null.
 */
async function waitingPairOf(db: Firestore, uid: string) {
  const user = await userRef(db, uid).get();
  if (!user.exists || user.get("role") !== "A") return null;
  const pair = await pairRef(db, user.get("pairKey") as string).get();
  if (!pair.exists || pair.get("status") !== "waiting" || pair.get("memberB")) return null;
  if (pair.get("memberA") !== uid) return null;
  return pair;
}

// ---------- triggers ----------

/** pairs/{id} created: store its artists' search keys so new profiles can find it. */
export async function handlePairCreated(db: Firestore, snap: DocumentSnapshot) {
  const d = snap.data();
  if (!d || d.artistKeys || typeof d.artistA !== "string" || typeof d.artistB !== "string") return;
  await snap.ref.update({ artistKeys: twinArtistKeys({ artistA: d.artistA, artistB: d.artistB }) });
}

/**
 * twinProfiles/{uid} written. The server's own writes (processedAt is set) and deletes are
 * ignored; a client write (create, or a full overwrite, which drops the server fields) is
 * processed and matched.
 */
export async function handleProfileWritten(
  db: Firestore,
  uid: string,
  after: DocumentData | undefined,
) {
  if (!after || after.processedAt) return;
  await processProfile(db, uid);
  await matchProfile(db, uid);
}

async function processProfile(db: Firestore, uid: string) {
  const ref = profileRef(db, uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.get("processedAt")) return;
    tx.update(ref, {
      artistKeys: twinArtistKeys(asProfile(snap.data()!)),
      matchedAt: null,
      processedAt: FieldValue.serverTimestamp(),
    });
  });
}

// ---------- matching ----------

export type MatchOutcome =
  | "none"
  | "skipped"
  | "new-new"
  | "new-old"
  | "dry-new-new"
  | "dry-new-old";

/** Look for my twin among new profiles, then among old cards. Safe to call any time. */
export async function matchProfile(
  db: Firestore,
  uid: string,
  joins?: boolean,
): Promise<MatchOutcome> {
  const snap = await profileRef(db, uid).get();
  if (!snap.exists || !snap.get("processedAt") || snap.get("matchedAt")) return "skipped";
  const mine = await waitingPairOf(db, uid);
  if (!mine) return "skipped";
  const live = joins ?? (await joinsEnabled(db));
  const me = asProfile(snap.data()!);
  const keys = (snap.get("artistKeys") as string[] | undefined) ?? twinArtistKeys(me);

  // When joins are live, an upgraded person's old hashes go: their data now lives here only.
  if (live) await dropHashes(db, uid, mine.id);

  // 1. New ↔ new.
  for (const key of keys) {
    const q = await db
      .collection("twinProfiles")
      .where("artistKeys", "array-contains", key)
      .where("listeningDecade", "==", me.listeningDecade)
      .limit(CANDIDATE_LIMIT)
      .get();
    for (const d of q.docs) {
      if (d.id === uid || d.get("matchedAt") || !d.get("processedAt")) continue;
      if (!twinCompatible(me, asProfile(d.data()))) continue;
      const theirs = await waitingPairOf(db, d.id);
      if (!theirs) continue;
      if (!live) {
        logger.info("twin dry run: would match new ↔ new", { uid, other: d.id });
        return "dry-new-new";
      }
      // Keep the older waiting pair; the other person moves into it.
      const [keep, drop] = olderFirst(mine, theirs);
      if (await join(db, keep.id, drop.id, drop.get("memberA") as string)) return "new-new";
    }
  }

  // 2. New ↔ old card.
  for (const key of keys) {
    const q = await db
      .collection("pairs")
      .where("artistKeys", "array-contains", key)
      .where("status", "==", "waiting")
      .limit(CANDIDATE_LIMIT)
      .get();
    for (const d of q.docs) {
      if (d.id === mine.id || d.get("memberA") === uid || d.get("memberB")) continue;
      if (!(await matchesOldPair(me, { id: d.id, ...d.data() } as OldPair))) continue;
      if (!live) {
        logger.info("twin dry run: would match new ↔ old", { uid, pair: d.id });
        return "dry-new-old";
      }
      if (await join(db, d.id, mine.id, uid)) return "new-old";
    }
  }
  return "none";
}

const createdMillis = (s: DocumentSnapshot) =>
  (s.get("createdAt") as Timestamp | undefined)?.toMillis() ?? 0;
const olderFirst = (a: DocumentSnapshot, b: DocumentSnapshot) =>
  createdMillis(a) <= createdMillis(b) ? [a, b] : [b, a];

/**
 * In one transaction: `joiner` (creator of the waiting pair `dropId`) becomes member B of the
 * waiting pair `keepId`, their users doc points at it, and their now-empty pair is deleted.
 */
async function join(db: Firestore, keepId: string, dropId: string, joiner: string) {
  const ok = await db.runTransaction(async (tx) => {
    const [keep, drop, joinerUser] = await tx.getAll(
      pairRef(db, keepId),
      pairRef(db, dropId),
      userRef(db, joiner),
    );
    if (!keep.exists || keep.get("status") !== "waiting" || keep.get("memberB")) return false;
    const owner = keep.get("memberA") as string;
    if (owner === joiner) return false;
    if (!drop.exists || drop.get("status") !== "waiting" || drop.get("memberB")) return false;
    if (drop.get("memberA") !== joiner) return false;
    if (!joinerUser.exists || joinerUser.get("pairKey") !== dropId) return false;
    if (joinerUser.get("role") !== "A") return false;
    const [ownerUser, ownerProfile, joinerProfile] = await tx.getAll(
      userRef(db, owner),
      profileRef(db, owner),
      profileRef(db, joiner),
    );
    if (!ownerUser.exists || ownerUser.get("pairKey") !== keepId) return false;

    tx.update(keep.ref, {
      memberB: joiner,
      status: "active",
      joinedAt: FieldValue.serverTimestamp(),
    });
    tx.update(joinerUser.ref, { pairKey: keepId, role: "B" });
    tx.delete(drop.ref);
    const now = FieldValue.serverTimestamp();
    for (const p of [ownerProfile, joinerProfile])
      if (p.exists) tx.update(p.ref, { matchedAt: now });
    return true;
  });
  if (ok) logger.info("twin matched", { pair: keepId });
  return ok;
}

/** Remove the age hashes from my card and my waiting pair (keeps `v` so no rule path changes). */
async function dropHashes(db: Firestore, uid: string, pairId: string) {
  const del = FieldValue.delete();
  const user = await userRef(db, uid).get();
  const pair = await pairRef(db, pairId).get();
  const batch = db.batch();
  let n = 0;
  if (user.get("selfAgeH") || user.get("twinAgeHs")) {
    batch.update(user.ref, { selfAgeH: del, twinAgeHs: del, v: del });
    n++;
  }
  if (pair.get("aSelfAgeH") || pair.get("aTwinAgeHs")) {
    batch.update(pair.ref, { aSelfAgeH: del, aTwinAgeHs: del });
    n++;
  }
  if (n) {
    await batch.commit();
    logger.info("dropped old age hashes", { uid });
  }
}

// ---------- weekly sweep ----------

const SWEEP_PAGE = 300;
const SWEEP_BUDGET_MS = 480_000;

/**
 * Process any profile whose event never ran and re-match every unmatched one, so a change to the
 * matching rules reaches everyone without re-uploads. Continues from a cursor when out of time.
 */
export async function twinSweep(db: Firestore) {
  const started = Date.now();
  const cursorRef = db.doc("twinMeta/_sweep");
  let after = (await cursorRef.get()).get("after") as string | undefined;
  const live = await joinsEnabled(db);
  const tally: Record<string, number> = {};
  let done = false;
  let outOfTime = false;
  while (!done && !outOfTime) {
    let q = db.collection("twinProfiles").orderBy("__name__").limit(SWEEP_PAGE);
    if (after) q = q.startAfter(after);
    const page = await q.get();
    for (const d of page.docs) {
      if (Date.now() - started >= SWEEP_BUDGET_MS) {
        outOfTime = true;
        break;
      }
      after = d.id;
      if (d.get("matchedAt")) continue;
      if (!d.get("processedAt")) await processProfile(db, d.id);
      const outcome = await matchProfile(db, d.id, live).catch((e) => {
        logger.warn("sweep match failed", { uid: d.id, error: String(e) });
        return "error";
      });
      tally[outcome] = (tally[outcome] ?? 0) + 1;
    }
    if (!outOfTime && page.size < SWEEP_PAGE) done = true;
  }
  // Finished: start from the top next week. Out of time: continue from here.
  await cursorRef.set({ after: done || !after ? FieldValue.delete() : after }, { merge: true });
  logger.info("twin sweep", { live, done, ...tally });
  return { live, done, tally };
}
