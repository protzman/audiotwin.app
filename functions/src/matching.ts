/**
 * Taste matching against Firestore (admin SDK, so security rules don't apply here).
 *
 * tasteProfiles/{uid}       client-created (topArtists, songs, exactKey, wantOne, wantGroups,
 *                           createdAt; never changed here). Server fields, all optional so old
 *                           documents keep working: processedAt, lastTriedAt, who, exactKey
 *                           (recomputed), artistKeys, oneMatchId, groupIds, groupCount, matchIds.
 * tasteMatches/{id}         what members see: kind, members, left, aliases, shared, status.
 * tasteMatchPrivate/{id}    server-only: kind, status, open, active, artistKeys, whoByUid.
 * tasteAvoid/{who}          server-only: { avoid: who[] }, both ways, kept after a profile is
 *                           deleted so a block survives "change my taste" and a new account.
 * tasteCounts/_meta         { profiles }; a:{tasteKey}, s:{songKey}: { n }. Rarity.
 * tasteCounts/_twinPrior    { pairs, artists: { tasteKey: n } }: cold-start popularity.
 * tasteEvents/{eventId}     once-only guard for counter changes on delete.
 * tasteSeen/{who}           server-only: { uploads, last }. Only the first upload matches at once.
 *
 * Every handler is safe to run twice: triggers retry, and the daily sweep re-runs matching.
 */
import { createHash } from "node:crypto";
import { getAuth } from "firebase-admin/auth";
import {
  FieldValue,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
  type Query,
  type Timestamp,
  type Transaction,
} from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import {
  DEFAULT_T,
  exactKey,
  exactOneQualifies,
  findGroupFor,
  isMainstream,
  qualifiers,
  type Counts,
  type OpenGroup,
  type TasteProfile,
} from "../../src/lib/taste/score";
import { makeAliases, profileKeys, sharedArtists } from "../../src/lib/taste/assemble";

type Stored = {
  topArtists: string[];
  songs: { title: string; artists: string[] }[];
  exactKey?: string;
  wantOne: boolean;
  wantGroups: boolean;
  processedAt?: Timestamp;
  who?: string;
  oneMatchId?: string | null;
  groupIds?: string[];
  groupCount?: number;
  matchIds?: string[];
};
type MatchDoc = {
  kind: "one" | "group";
  members: string[];
  left: string[];
  aliases: Record<string, string>;
  shared: string[];
  status: "active" | "ended";
};
type MatchPrivate = {
  kind: "one" | "group";
  status: "active" | "ended";
  open: boolean;
  /** Members who haven't left, kept in step with tasteMatches/{id}. */
  active: string[];
  artistKeys: string[];
  whoByUid: Record<string, string>;
};

const MAX_GROUPS = 3;
const MAX_GROUP_SIZE = 5;
/** Candidates scored per round; each costs about one profile read plus its new count reads. */
const CANDIDATE_LIMIT = 50;
const OPEN_GROUP_LIMIT = 30;

const profileRef = (db: Firestore, uid: string) => db.doc(`tasteProfiles/${uid}`);
const matchRef = (db: Firestore, id: string) => db.doc(`tasteMatches/${id}`);
const privateRef = (db: Firestore, id: string) => db.doc(`tasteMatchPrivate/${id}`);
const avoidRef = (db: Firestore, who: string) => db.doc(`tasteAvoid/${who}`);
const asProfile = (uid: string, d: DocumentData): TasteProfile => ({
  uid,
  topArtists: d.topArtists ?? [],
  songs: d.songs ?? [],
});
const activeMembers = (m: Pick<MatchDoc, "members" | "left">) =>
  m.members.filter((u) => !(m.left ?? []).includes(u));
const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

async function getAllChunked(db: Firestore, refs: DocumentReference[]) {
  const out: DocumentSnapshot[] = [];
  for (let i = 0; i < refs.length; i += 300)
    out.push(...(await db.getAll(...refs.slice(i, i + 300))));
  return out;
}

// ---------- identity ----------

/**
 * A stable, anonymous id for a person: a hash of their Google account id, which stays the same
 * after "Delete my data" (a new sign-in gets a new uid). Falls back to the uid.
 */
export async function whoFor(uid: string): Promise<string> {
  let id = `uid:${uid}`;
  try {
    const user = await getAuth().getUser(uid);
    const google = user.providerData.find((p) => p.providerId === "google.com");
    if (google?.uid) id = `google:${google.uid}`;
  } catch (e) {
    logger.warn("identity lookup failed; using uid", { error: String(e) });
  }
  return createHash("sha256").update(`audiotwin-taste:${id}`).digest("hex");
}

async function avoidSet(db: Firestore, who: string | undefined) {
  if (!who) return new Set<string>();
  const snap = await avoidRef(db, who).get();
  return new Set<string>((snap.get("avoid") as string[] | undefined) ?? []);
}

/** Record that these people must never share a chat again, in both directions, atomically. */
async function writeAvoid(db: Firestore, pairs: [string, string][]) {
  const byWho = new Map<string, Set<string>>();
  for (const [a, b] of pairs) {
    if (!a || !b || a === b) continue;
    byWho.set(a, (byWho.get(a) ?? new Set()).add(b));
    byWho.set(b, (byWho.get(b) ?? new Set()).add(a));
  }
  if (!byWho.size) return;
  const batch = db.batch();
  for (const [who, others] of byWho)
    batch.set(avoidRef(db, who), { avoid: FieldValue.arrayUnion(...others) }, { merge: true });
  await batch.commit();
}

// ---------- rarity counts ----------

function countWrites(tx: Transaction, db: Firestore, p: TasteProfile, by: 1 | -1) {
  const { artistKeys, songKeys } = profileKeys(p);
  const inc = FieldValue.increment(by);
  tx.set(db.doc("tasteCounts/_meta"), { profiles: inc }, { merge: true });
  for (const k of artistKeys) tx.set(db.doc(`tasteCounts/a:${k}`), { n: inc }, { merge: true });
  for (const k of songKeys) tx.set(db.doc(`tasteCounts/s:${k}`), { n: inc }, { merge: true });
}

/** Counts are read on demand and kept for the rest of one matching run. */
class CountCache {
  private artists = new Map<string, number>();
  private songs = new Map<string, number>();
  private meta?: { profiles: number; prior?: Counts["prior"] };
  constructor(private db: Firestore) {}

  async load(profiles: readonly TasteProfile[]): Promise<Counts> {
    const a = new Set<string>();
    const s = new Set<string>();
    for (const p of profiles) {
      const k = profileKeys(p);
      k.artistKeys.forEach((x) => !this.artists.has(x) && a.add(x));
      k.songKeys.forEach((x) => !this.songs.has(x) && s.add(x));
    }
    const artistKeys = [...a];
    const songKeys = [...s];
    const head = this.meta
      ? []
      : [this.db.doc("tasteCounts/_meta"), this.db.doc("tasteCounts/_twinPrior")];
    const snaps = await getAllChunked(this.db, [
      ...head,
      ...artistKeys.map((k) => this.db.doc(`tasteCounts/a:${k}`)),
      ...songKeys.map((k) => this.db.doc(`tasteCounts/s:${k}`)),
    ]);
    if (!this.meta) {
      const prior = snaps[1]?.data();
      this.meta = {
        profiles: (snaps[0]?.get("profiles") as number | undefined) ?? 0,
        prior: prior ? { pairs: prior.pairs ?? 0, artists: prior.artists ?? {} } : undefined,
      };
    }
    const n = (i: number) => (snaps[head.length + i]?.get("n") as number | undefined) ?? 0;
    artistKeys.forEach((k, i) => this.artists.set(k, n(i)));
    songKeys.forEach((k, i) => this.songs.set(k, n(artistKeys.length + i)));
    return {
      profiles: this.meta.profiles,
      artists: this.artists,
      songs: this.songs,
      prior: this.meta.prior,
    };
  }
}

// ---------- triggers ----------

/**
 * First look at a new profile: fill in the server fields and count it, once. A redelivered event,
 * or a late one for a profile that was deleted and created again since, changes nothing.
 */
export async function handleProfileCreated(
  db: Firestore,
  uid: string,
  eventCreateTime?: Timestamp,
) {
  const who = await whoFor(uid);
  const ref = profileRef(db, uid);
  const seenRef = db.doc(`tasteSeen/${who}`);
  const outcome = await db.runTransaction(async (tx) => {
    const [snap, seen] = await tx.getAll(ref, seenRef);
    if (!snap.exists || snap.get("processedAt")) return null;
    if (eventCreateTime && snap.createTime && !snap.createTime.isEqual(eventCreateTime))
      return null;
    const p = asProfile(uid, snap.data()!);
    tx.update(ref, {
      exactKey: exactKey(p.topArtists) ?? "",
      artistKeys: profileKeys(p).artistKeys,
      who,
      oneMatchId: null,
      groupIds: [],
      groupCount: 0,
      matchIds: [],
      processedAt: FieldValue.serverTimestamp(),
      lastTriedAt: FieldValue.serverTimestamp(),
    });
    countWrites(tx, db, p, 1);
    // First profile from this account: match now. A re-upload waits for the daily sweep, which
    // keeps cost down and stops remove-and-re-upload loops from fishing for matches.
    tx.set(
      seenRef,
      { uploads: FieldValue.increment(1), last: FieldValue.serverTimestamp() },
      { merge: true },
    );
    return { first: !seen.exists };
  });
  if (outcome?.first) await findMatches(db, uid);
  else if (outcome) logger.info("re-upload; matching waits for the daily sweep");
}

/**
 * The profile is gone ("Change my taste", "Remove", "Delete my data"): uncount it, leave every
 * taste chat it was ever in, and erase every message it sent there.
 */
export async function handleProfileDeleted(
  db: Firestore,
  uid: string,
  data: DocumentData,
  eventId: string,
) {
  if (data.processedAt) {
    await db.runTransaction(async (tx) => {
      const guard = db.doc(`tasteEvents/${eventId}`);
      if ((await tx.get(guard)).exists) return;
      tx.create(guard, { at: FieldValue.serverTimestamp() });
      countWrites(tx, db, asProfile(uid, data), -1);
    });
  }
  const ids = new Set<string>([
    ...((data.matchIds as string[] | undefined) ?? []),
    ...((data.groupIds as string[] | undefined) ?? []),
    ...(data.oneMatchId ? [data.oneMatchId as string] : []),
  ]);
  for (const id of ids) {
    // Leaving fires handleLeaves, which frees everyone else's slots and ends or deletes the room.
    await db
      .runTransaction(async (tx) => {
        const snap = await tx.get(matchRef(db, id));
        if (!snap.exists) return;
        const m = snap.data() as MatchDoc;
        if (m.members.includes(uid) && !m.left.includes(uid))
          tx.update(snap.ref, { left: FieldValue.arrayUnion(uid) });
      })
      .catch((e) => logger.warn("leave on delete failed", { match: id, error: String(e) }));
    await deleteWhere(db, matchRef(db, id).collection("messages").where("senderId", "==", uid));
  }
}

async function deleteWhere(db: Firestore, q: Query) {
  for (;;) {
    const page = await q.limit(400).get();
    if (page.empty) return;
    const batch = db.batch();
    page.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

/** Someone left a group, blocked their Top-5 twin, or deleted their profile. */
export async function handleLeaves(
  db: Firestore,
  id: string,
  before: DocumentData,
  after: DocumentData,
) {
  const was = (before.left ?? []) as string[];
  const leavers = ((after.left ?? []) as string[]).filter((u) => !was.includes(u));
  if (!leavers.length) return;

  // Decide from the room as it is now, not from this event's snapshot: two leave events can
  // arrive in either order.
  const outcome = await db.runTransaction(async (tx) => {
    const [ms, ps] = await tx.getAll(matchRef(db, id), privateRef(db, id));
    if (!ms.exists) return null;
    const m = ms.data() as MatchDoc;
    const priv = (ps.data() ?? {}) as Partial<MatchPrivate>;
    const active = activeMembers(m);
    const ended = m.kind === "one" || active.length < 2;
    if (ended && m.status !== "ended") tx.update(ms.ref, { status: "ended" });
    if (ps.exists)
      tx.update(ps.ref, {
        status: ended ? "ended" : "active",
        open: !ended && m.kind === "group" && active.length < MAX_GROUP_SIZE,
        active,
      });
    return { m, active, ended, whoByUid: priv.whoByUid ?? {} };
  });
  if (!outcome) return;
  const { m, active, ended, whoByUid } = outcome;

  // Nobody here is matched with the people they left again: a Top-5 twin both ways, a group
  // between each leaver and everyone else in it.
  const who = (u: string) => whoByUid[u];
  const pairs: [string, string][] =
    m.kind === "one"
      ? [[who(m.members[0]), who(m.members[1])]]
      : leavers.flatMap((l) =>
          m.members.filter((u) => u !== l).map((u): [string, string] => [who(l), who(u)]),
        );
  await writeAvoid(db, pairs);

  const freed = m.kind === "one" ? m.members : ended ? [...leavers, ...active] : leavers;
  for (const u of new Set(freed)) await freeSlot(db, u, id, m.kind);

  if (ended) await closeRoom(db, id);
  else
    await refreshGroup(db, id, active).catch((e) =>
      logger.warn("group refresh failed", { match: id, error: String(e) }),
    );

  for (const u of new Set(freed)) await findMatches(db, u);
}

/** An ended room is deleted with its messages, unless someone reported it (kept for review). */
async function closeRoom(db: Firestore, id: string) {
  const reported = await db.collection("reports").where("matchId", "==", id).limit(1).get();
  if (!reported.empty) {
    logger.info("ended room kept for a report", { match: id });
    return;
  }
  await deleteWhere(db, matchRef(db, id).collection("messages"));
  await privateRef(db, id).delete();
  await matchRef(db, id).delete();
  logger.info("ended room deleted", { match: id });
}

/** After someone leaves: the header and the search keys describe only the people still there. */
async function refreshGroup(db: Firestore, id: string, active: string[]) {
  const snaps = await getAllChunked(
    db,
    active.map((u) => profileRef(db, u)),
  );
  const members = snaps.filter((s) => s.exists).map((s) => asProfile(s.id, s.data()!));
  const counts = await new CountCache(db).load(members);
  await matchRef(db, id).update({ shared: sharedArtists(members, counts) });
  await privateRef(db, id).update({
    artistKeys: [...new Set(members.flatMap((p) => profileKeys(p).artistKeys))],
  });
}

async function freeSlot(db: Firestore, uid: string, id: string, kind: "one" | "group") {
  const ref = profileRef(db, uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const d = snap.data() as Stored;
    if (kind === "one" && d.oneMatchId === id) tx.update(ref, { oneMatchId: null });
    if (kind === "group" && (d.groupIds ?? []).includes(id))
      tx.update(ref, {
        groupIds: FieldValue.arrayRemove(id),
        groupCount: FieldValue.increment(-1),
      });
  });
}

// ---------- matching ----------

type Run = { counts: CountCache; avoid: Set<string>; who: string };

/** Look for a Top-5 twin and fill free group seats for one person. Safe to call any time. */
export async function findMatches(db: Firestore, uid: string) {
  const ref = profileRef(db, uid);
  const snap = await ref.get();
  if (!snap.exists || !snap.get("processedAt")) return;
  const me = snap.data() as Stored;
  const who = me.who ?? (await whoFor(uid));
  const run: Run = { counts: new CountCache(db), avoid: await avoidSet(db, who), who };
  if (me.wantOne && !me.oneMatchId) await findOne(db, uid, me, run);
  if (me.wantGroups) await fillGroups(db, uid, run);
  await ref.update({ lastTriedAt: FieldValue.serverTimestamp() }).catch(() => undefined);
}

async function findOne(db: Firestore, uid: string, me: Stored, run: Run) {
  if (!me.exactKey) return;
  const mine = asProfile(uid, me);
  const q = await db
    .collection("tasteProfiles")
    .where("exactKey", "==", me.exactKey)
    .where("wantOne", "==", true)
    .where("oneMatchId", "==", null)
    .limit(20)
    .get();
  const options = q.docs.filter(
    (d) => d.id !== uid && d.get("processedAt") && !run.avoid.has(d.get("who") as string),
  );
  if (!options.length) return;
  const counts = await run.counts.load([mine]);
  const other = options.find((d) => exactOneQualifies(mine, asProfile(d.id, d.data()), counts));
  if (!other) return;
  const otherWho = (other.get("who") as string | undefined) ?? (await whoFor(other.id));

  const ref = db.collection("tasteMatches").doc();
  const created = await db.runTransaction(async (tx) => {
    const [a, b] = await tx.getAll(profileRef(db, uid), other.ref);
    if (!a.exists || !b.exists || a.get("oneMatchId") || b.get("oneMatchId")) return false;
    if (!a.get("wantOne") || !b.get("wantOne")) return false;
    const members = [uid, other.id];
    tx.create(ref, {
      kind: "one",
      members,
      left: [],
      aliases: makeAliases(members),
      shared: me.topArtists,
      status: "active",
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.create(privateRef(db, ref.id), {
      kind: "one",
      status: "active",
      open: false,
      active: members,
      artistKeys: [],
      whoByUid: { [uid]: run.who, [other.id]: otherWho },
    } satisfies MatchPrivate);
    for (const s of [a, b])
      tx.update(s.ref, { oneMatchId: ref.id, matchIds: FieldValue.arrayUnion(ref.id) });
    return true;
  });
  if (created) logger.info("top-5 twin matched", { match: ref.id });
}

async function fillGroups(db: Firestore, uid: string, run: Run) {
  for (let round = 0; round < MAX_GROUPS; round++) {
    const snap = await profileRef(db, uid).get();
    if (!snap.exists) return;
    const me = snap.data() as Stored;
    const groupIds = me.groupIds ?? [];
    if (!me.wantGroups || groupIds.length >= MAX_GROUPS) return;
    const mine = asProfile(uid, me);
    // Search only on my non-mainstream artists: a group needs distinctive overlap anyway, and
    // querying on a huge artist would fill the candidate limit with that artist's fans.
    const myCounts = await run.counts.load([mine]);
    const myKeys = profileKeys(mine)
      .artistKeys.filter((k) => !isMainstream(k, myCounts))
      .slice(0, 30);
    if (!myKeys.length) return;

    const [candSnap, openSnap, mySnaps] = await Promise.all([
      db
        .collection("tasteProfiles")
        .where("artistKeys", "array-contains-any", myKeys)
        .where("wantGroups", "==", true)
        .where("groupCount", "<", MAX_GROUPS)
        .limit(CANDIDATE_LIMIT)
        .get(),
      db
        .collection("tasteMatchPrivate")
        .where("artistKeys", "array-contains-any", myKeys)
        .where("open", "==", true)
        .limit(OPEN_GROUP_LIMIT)
        .get(),
      getAllChunked(
        db,
        groupIds.map((g) => privateRef(db, g)),
      ),
    ]);

    const byUid = new Map<string, TasteProfile>();
    const whoOf = new Map<string, string>([[uid, run.who]]);
    const candidates: TasteProfile[] = [];
    for (const d of candSnap.docs) {
      if (d.id === uid || !d.get("processedAt")) continue;
      const profile = asProfile(d.id, d.data());
      byUid.set(d.id, profile);
      whoOf.set(d.id, d.get("who") as string);
      if (!run.avoid.has(d.get("who") as string)) candidates.push(profile);
    }

    const openDocs = openSnap.docs
      .map((d) => ({ id: d.id, g: d.data() as MatchPrivate }))
      .filter(
        ({ g }) =>
          g.kind === "group" &&
          g.status === "active" &&
          !g.active.includes(uid) &&
          !Object.keys(g.whoByUid).includes(uid) &&
          g.active.every((u) => !run.avoid.has(g.whoByUid[u])),
      );
    for (const { g } of openDocs) for (const [u, w] of Object.entries(g.whoByUid)) whoOf.set(u, w);
    const missing = [...new Set(openDocs.flatMap(({ g }) => g.active))].filter(
      (u) => !byUid.has(u),
    );
    for (const s of await getAllChunked(
      db,
      missing.map((u) => profileRef(db, u)),
    ))
      if (s.exists) byUid.set(s.id, asProfile(s.id, s.data()!));
    const openGroups: (OpenGroup & { active: string[] })[] = [];
    for (const { id, g } of openDocs) {
      const members = g.active.map((u) => byUid.get(u));
      if (members.every(Boolean))
        openGroups.push({ id, members: members as TasteProfile[], active: g.active });
    }
    const myGroups = mySnaps
      .filter((s) => s.exists)
      .map((s) => ({ id: s.id, members: (s.get("active") as string[] | undefined) ?? [] }));

    const counts = await run.counts.load([
      mine,
      ...candidates,
      ...openGroups.flatMap((g) => g.members),
    ]);
    // Two candidates may have left or blocked each other: load the avoid lists of those who
    // could actually end up in a trio with me.
    const eligible = qualifiers(mine, candidates, counts, DEFAULT_T);
    const avoidOf = new Map<string, Set<string>>([[run.who, run.avoid]]);
    const eligibleWhos = [...new Set(eligible.map((p) => whoOf.get(p.uid)!).filter(Boolean))];
    for (const s of await getAllChunked(
      db,
      eligibleWhos.map((w) => avoidRef(db, w)),
    ))
      avoidOf.set(s.id, new Set((s.get("avoid") as string[] | undefined) ?? []));
    const avoids = (a: string, b: string) => {
      const wa = whoOf.get(a);
      const wb = whoOf.get(b);
      if (!wa || !wb) return false;
      return !!avoidOf.get(wa)?.has(wb) || !!avoidOf.get(wb)?.has(wa);
    };

    const result = findGroupFor(mine, eligible, openGroups, myGroups, counts, DEFAULT_T, avoids);
    if (!result) return;
    let done: boolean;
    if ("join" in result) {
      const group = openGroups.find((g) => g.id === result.join)!;
      done = await joinGroup(db, group, mine, run.who, counts);
    } else {
      const [b, c] = result.create.map((u) => byUid.get(u)!);
      const whos = [run.who];
      for (const p of [b, c]) whos.push(whoOf.get(p.uid) ?? (await whoFor(p.uid)));
      done = await createGroup(db, [mine, b, c], whos, counts);
    }
    if (!done) return; // state changed under us; the next arrival or the daily sweep tries again
  }
}

async function joinGroup(
  db: Firestore,
  group: OpenGroup & { active: string[] },
  me: TasteProfile,
  who: string,
  counts: Counts,
) {
  const id = group.id;
  return db.runTransaction(async (tx) => {
    const [gs, ps, me$] = await tx.getAll(
      matchRef(db, id),
      privateRef(db, id),
      profileRef(db, me.uid),
    );
    if (!gs.exists || !ps.exists || !me$.exists) return false;
    const g = gs.data() as MatchDoc;
    const priv = ps.data() as MatchPrivate;
    const active = activeMembers(g);
    if (!priv.open || g.status !== "active" || active.length >= MAX_GROUP_SIZE) return false;
    // Scored against exactly these people? Someone may have joined or left since.
    if (!sameSet(active, group.active)) return false;
    if (g.members.includes(me.uid) || ((me$.get("groupCount") as number) ?? 0) >= MAX_GROUPS)
      return false;
    const size = active.length + 1;
    tx.update(gs.ref, {
      members: FieldValue.arrayUnion(me.uid),
      aliases: makeAliases([...g.members, me.uid], g.aliases),
      shared: sharedArtists([...group.members, me], counts),
    });
    tx.update(ps.ref, {
      active: FieldValue.arrayUnion(me.uid),
      artistKeys: FieldValue.arrayUnion(...profileKeys(me).artistKeys),
      [`whoByUid.${me.uid}`]: who,
      open: size < MAX_GROUP_SIZE,
    });
    tx.update(me$.ref, {
      groupIds: FieldValue.arrayUnion(id),
      groupCount: FieldValue.increment(1),
      matchIds: FieldValue.arrayUnion(id),
    });
    logger.info("joined group", { match: id, size });
    return true;
  });
}

async function createGroup(db: Firestore, members: TasteProfile[], whos: string[], counts: Counts) {
  const ref = db.collection("tasteMatches").doc();
  const uids = members.map((m) => m.uid);
  return db.runTransaction(async (tx) => {
    const snaps = await tx.getAll(...uids.map((u) => profileRef(db, u)));
    if (
      snaps.some(
        (s) =>
          !s.exists ||
          !s.get("processedAt") ||
          !s.get("wantGroups") ||
          ((s.get("groupCount") as number) ?? 0) >= MAX_GROUPS,
      )
    )
      return false;
    // Re-check, against everyone's groups as they are now, that no two groups would share two
    // of the same other people (a concurrent arrival may just have grouped some of us).
    const theirGroups = [...new Set(snaps.flatMap((s) => (s.get("groupIds") as string[]) ?? []))];
    const groupSnaps = theirGroups.length
      ? await tx.getAll(...theirGroups.map((g) => privateRef(db, g)))
      : [];
    for (const g of groupSnaps) {
      const active = (g.get("active") as string[] | undefined) ?? [];
      for (const u of uids) {
        if (!active.includes(u)) continue;
        if (uids.filter((x) => x !== u && active.includes(x)).length >= 2) return false;
      }
    }
    tx.create(ref, {
      kind: "group",
      members: uids,
      left: [],
      aliases: makeAliases(uids),
      shared: sharedArtists(members, counts),
      status: "active",
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.create(privateRef(db, ref.id), {
      kind: "group",
      status: "active",
      open: true,
      active: uids,
      artistKeys: [...new Set(members.flatMap((m) => profileKeys(m).artistKeys))],
      whoByUid: Object.fromEntries(uids.map((u, i) => [u, whos[i]])),
    } satisfies MatchPrivate);
    for (const s of snaps)
      tx.update(s.ref, {
        groupIds: FieldValue.arrayUnion(ref.id),
        groupCount: FieldValue.increment(1),
        matchIds: FieldValue.arrayUnion(ref.id),
      });
    logger.info("formed group", { match: ref.id });
    return true;
  });
}

// ---------- daily sweep ----------

const SWEEP_NEW = 100;
const SWEEP_RETRY = 25;

/**
 * Once a day: process profiles the create trigger missed (dropped events, or a rebuild), then
 * give the people still looking another try, oldest attempt first. Bounded so reads stay small.
 */
export async function sweep(db: Firestore) {
  const cursorRef = db.doc("tasteCounts/_sweep");
  const since = (await cursorRef.get()).get("since") as Timestamp | undefined;
  let q = db.collection("tasteProfiles").orderBy("createdAt").limit(SWEEP_NEW);
  if (since) q = q.startAt(since);
  const fresh = await q.get();
  let processed = 0;
  let last: Timestamp | undefined;
  for (const d of fresh.docs) {
    if (!d.get("processedAt")) {
      await handleProfileCreated(db, d.id);
      processed++;
    }
    last = d.get("createdAt") as Timestamp | undefined;
  }
  // Move the cursor only past a full page; keep a day of overlap for late-arriving writes.
  if (last && fresh.size === SWEEP_NEW) await cursorRef.set({ since: last }, { merge: true });
  else if (last)
    await cursorRef.set(
      { since: new Date(Math.max(0, last.toMillis() - 24 * 3600 * 1000)) },
      { merge: true },
    );

  const stale = await db
    .collection("tasteProfiles")
    .orderBy("lastTriedAt")
    .endAt(new Date(Date.now() - 12 * 3600 * 1000))
    .limit(SWEEP_RETRY * 2)
    .get();
  let retried = 0;
  for (const d of stale.docs) {
    const p = d.data() as Stored;
    const seeking =
      (p.wantOne && !p.oneMatchId) || (p.wantGroups && (p.groupCount ?? 0) < MAX_GROUPS);
    if (seeking && retried < SWEEP_RETRY) {
      await findMatches(db, d.id);
      retried++;
    } else {
      await d.ref.update({ lastTriedAt: FieldValue.serverTimestamp() });
    }
  }
  logger.info("taste sweep", { processed, retried, more: fresh.size === SWEEP_NEW });
  return { processed, retried, more: fresh.size === SWEEP_NEW };
}
