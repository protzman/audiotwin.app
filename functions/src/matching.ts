/**
 * Taste matching against Firestore (admin SDK, so security rules don't apply here).
 *
 * tasteProfiles/{uid}  client-created; server adds exactKey (re-checked), oneMatchId, groupIds,
 *                      groupCount, artistKeys (for candidate queries), avoid (never re-match).
 * tasteCounts/_meta    { profiles }; tasteCounts/a:{artistKey}, s:{songKey}: { n }. Rarity.
 * tasteMatches/{id}    kind one|group, members, left, aliases, shared, artistKeys, status, open.
 */
import {
  FieldValue,
  type DocumentData,
  type DocumentReference,
  type Firestore,
} from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import {
  DEFAULT_T,
  exactKey,
  exactOneQualifies,
  findGroupFor,
  isMainstream,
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
  oneMatchId?: string | null;
  groupIds?: string[];
  groupCount?: number;
  avoid?: string[];
};
type MatchDoc = {
  kind: "one" | "group";
  members: string[];
  left: string[];
  aliases: Record<string, string>;
  status: "active" | "ended";
  open: boolean;
};

const MAX_GROUPS = 3;
const MAX_GROUP_SIZE = 5;
/** Candidates scored per arrival; each costs ~15 count reads. Raise when the app grows. */
const CANDIDATE_LIMIT = 100;

const profileRef = (db: Firestore, uid: string) => db.doc(`tasteProfiles/${uid}`);
const matchRef = (db: Firestore, id: string) => db.doc(`tasteMatches/${id}`);
const asProfile = (uid: string, d: DocumentData): TasteProfile => ({
  uid,
  topArtists: d.topArtists ?? [],
  songs: d.songs ?? [],
});
const activeMembers = (m: Pick<MatchDoc, "members" | "left">) =>
  m.members.filter((u) => !(m.left ?? []).includes(u));

async function getAllChunked(db: Firestore, refs: DocumentReference[]) {
  const out = [];
  for (let i = 0; i < refs.length; i += 300)
    out.push(...(await db.getAll(...refs.slice(i, i + 300))));
  return out;
}

// ---------- rarity counts ----------

async function bumpCounts(db: Firestore, p: TasteProfile, by: 1 | -1) {
  const { artistKeys, songKeys } = profileKeys(p);
  const batch = db.batch();
  const inc = FieldValue.increment(by);
  batch.set(db.doc("tasteCounts/_meta"), { profiles: inc }, { merge: true });
  for (const k of artistKeys) batch.set(db.doc(`tasteCounts/a:${k}`), { n: inc }, { merge: true });
  for (const k of songKeys) batch.set(db.doc(`tasteCounts/s:${k}`), { n: inc }, { merge: true });
  await batch.commit();
}

/** Counts for every artist and song of the given profiles (all a scorer can ask about). */
async function loadCounts(db: Firestore, profiles: TasteProfile[]): Promise<Counts> {
  const a = new Set<string>();
  const s = new Set<string>();
  for (const p of profiles) {
    const k = profileKeys(p);
    k.artistKeys.forEach((x) => a.add(x));
    k.songKeys.forEach((x) => s.add(x));
  }
  const artistKeys = [...a];
  const songKeys = [...s];
  const snaps = await getAllChunked(db, [
    db.doc("tasteCounts/_meta"),
    ...artistKeys.map((k) => db.doc(`tasteCounts/a:${k}`)),
    ...songKeys.map((k) => db.doc(`tasteCounts/s:${k}`)),
  ]);
  const n = (i: number) => (snaps[i]?.get("n") as number | undefined) ?? 0;
  return {
    profiles: (snaps[0]?.get("profiles") as number | undefined) ?? 0,
    artists: new Map(artistKeys.map((k, i) => [k, n(1 + i)])),
    songs: new Map(songKeys.map((k, i) => [k, n(1 + artistKeys.length + i)])),
  };
}

// ---------- triggers ----------

export async function handleProfileCreated(db: Firestore, uid: string, data: DocumentData) {
  const p = asProfile(uid, data);
  const { artistKeys } = profileKeys(p);
  try {
    await profileRef(db, uid).update({
      exactKey: exactKey(p.topArtists) ?? "",
      oneMatchId: null,
      groupIds: [],
      groupCount: 0,
      artistKeys,
      avoid: [],
    });
  } catch (e) {
    if ((e as { code?: number }).code === 5) return; // deleted before we got here
    throw e;
  }
  await bumpCounts(db, p, 1);
  await findMatches(db, uid);
}

export async function handleProfileDeleted(db: Firestore, uid: string, data: DocumentData) {
  await bumpCounts(db, asProfile(uid, data), -1);
  const ids = [...(data.oneMatchId ? [data.oneMatchId as string] : []), ...(data.groupIds ?? [])];
  for (const id of ids) {
    // Marking them as left fires handleLeaves, which frees everyone else's slots.
    await matchRef(db, id)
      .update({ left: FieldValue.arrayUnion(uid) })
      .catch(() => undefined);
    const mine = await matchRef(db, id).collection("messages").where("senderId", "==", uid).get();
    for (let i = 0; i < mine.docs.length; i += 400) {
      const batch = db.batch();
      mine.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
}

/** Someone left (group), blocked (Top-5 twin), or deleted their data. */
export async function handleLeaves(
  db: Firestore,
  id: string,
  before: DocumentData,
  after: DocumentData,
) {
  const was = (before.left ?? []) as string[];
  const leavers = ((after.left ?? []) as string[]).filter((u) => !was.includes(u));
  if (!leavers.length) return;
  const m = after as MatchDoc;
  const active = activeMembers(m);
  // Nobody here is matched with these people again.
  const avoidFor = (u: string) => m.members.filter((x) => x !== u);

  if (m.kind === "one") {
    // A Top-5 twin ends when either person blocks; both go back into the pool.
    await matchRef(db, id).update({ status: "ended", open: false });
    for (const u of m.members) await freeSlot(db, u, id, "one", avoidFor(u));
    for (const u of m.members) await findMatches(db, u);
    return;
  }

  const ended = active.length < 2;
  await matchRef(db, id).update({
    status: ended ? "ended" : m.status,
    open: !ended && active.length < MAX_GROUP_SIZE,
  });
  for (const u of leavers) await freeSlot(db, u, id, "group", avoidFor(u));
  if (ended) for (const u of active) await freeSlot(db, u, id, "group", []);
  for (const u of [...leavers, ...(ended ? active : [])]) await findMatches(db, u);
}

async function freeSlot(
  db: Firestore,
  uid: string,
  id: string,
  kind: "one" | "group",
  avoid: string[],
) {
  const ref = profileRef(db, uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const d = snap.data() as Stored;
    const update: Record<string, unknown> = {};
    if (avoid.length) update.avoid = FieldValue.arrayUnion(...avoid);
    if (kind === "one" && d.oneMatchId === id) update.oneMatchId = null;
    if (kind === "group" && (d.groupIds ?? []).includes(id)) {
      update.groupIds = FieldValue.arrayRemove(id);
      update.groupCount = FieldValue.increment(-1);
    }
    if (Object.keys(update).length) tx.update(ref, update);
  });
}

// ---------- matching ----------

export async function findMatches(db: Firestore, uid: string) {
  const snap = await profileRef(db, uid).get();
  if (!snap.exists) return;
  const me = snap.data() as Stored;
  if (me.wantOne && !me.oneMatchId) await findOne(db, uid, me);
  if (me.wantGroups) await fillGroups(db, uid);
}

async function findOne(db: Firestore, uid: string, me: Stored) {
  if (!me.exactKey) return;
  const mine = asProfile(uid, me);
  const q = await db
    .collection("tasteProfiles")
    .where("exactKey", "==", me.exactKey)
    .where("wantOne", "==", true)
    .where("oneMatchId", "==", null)
    .limit(20)
    .get();
  const avoid = new Set(me.avoid ?? []);
  const options = q.docs.filter(
    (d) => d.id !== uid && !avoid.has(d.id) && !((d.get("avoid") as string[]) ?? []).includes(uid),
  );
  if (!options.length) return;
  const counts = await loadCounts(db, [mine]);
  const other = options.find((d) => exactOneQualifies(mine, asProfile(d.id, d.data()), counts));
  if (!other) return;

  const ref = db.collection("tasteMatches").doc();
  const created = await db.runTransaction(async (tx) => {
    const [a, b] = await tx.getAll(profileRef(db, uid), other.ref);
    if (!a.exists || !b.exists || a.get("oneMatchId") || b.get("oneMatchId")) return false;
    const members = [uid, other.id];
    tx.create(ref, {
      kind: "one",
      members,
      left: [],
      aliases: makeAliases(members),
      shared: me.topArtists,
      artistKeys: [],
      status: "active",
      open: false,
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.update(a.ref, { oneMatchId: ref.id });
    tx.update(b.ref, { oneMatchId: ref.id });
    return true;
  });
  if (created) logger.info("top-5 twin matched", { match: ref.id });
}

async function fillGroups(db: Firestore, uid: string) {
  for (let round = 0; round < MAX_GROUPS; round++) {
    const snap = await profileRef(db, uid).get();
    if (!snap.exists) return;
    const me = snap.data() as Stored;
    const groupIds = me.groupIds ?? [];
    if (!me.wantGroups || groupIds.length >= MAX_GROUPS) return;
    const mine = asProfile(uid, me);
    // Search only on my non-mainstream artists: a group needs distinctive overlap anyway, and
    // querying on a huge artist would fill the candidate limit with that artist's fans.
    const myCounts = await loadCounts(db, [mine]);
    const myKeys = profileKeys(mine)
      .artistKeys.filter((k) => !isMainstream(k, myCounts))
      .slice(0, 30);
    if (!myKeys.length) return;
    const avoid = new Set(me.avoid ?? []);
    const ok = (d: DocumentData, id: string) =>
      id !== uid && !avoid.has(id) && !((d.avoid as string[]) ?? []).includes(uid);

    const [candSnap, openSnap, mySnaps] = await Promise.all([
      db
        .collection("tasteProfiles")
        .where("artistKeys", "array-contains-any", myKeys)
        .where("wantGroups", "==", true)
        .limit(CANDIDATE_LIMIT)
        .get(),
      db
        .collection("tasteMatches")
        .where("artistKeys", "array-contains-any", myKeys)
        .where("open", "==", true)
        .limit(50)
        .get(),
      getAllChunked(
        db,
        groupIds.map((g) => matchRef(db, g)),
      ),
    ]);

    const byUid = new Map<string, TasteProfile>();
    /** People who must never be grouped with me: blocked either way. */
    const blocksMe = new Set<string>();
    const candidates: TasteProfile[] = [];
    for (const d of candSnap.docs) {
      const data = d.data();
      const profile = asProfile(d.id, data);
      byUid.set(d.id, profile);
      if (((data.avoid as string[]) ?? []).includes(uid)) blocksMe.add(d.id);
      if (ok(data, d.id) && ((data.groupCount as number) ?? 0) < MAX_GROUPS)
        candidates.push(profile);
    }

    const openDocs = openSnap.docs.filter((d) => {
      const g = d.data() as MatchDoc;
      return (
        g.kind === "group" &&
        g.status === "active" &&
        !g.members.includes(uid) &&
        activeMembers(g).every((u) => !avoid.has(u))
      );
    });
    const missing = [
      ...new Set(openDocs.flatMap((d) => activeMembers(d.data() as MatchDoc))),
    ].filter((u) => !byUid.has(u));
    for (const s of await getAllChunked(
      db,
      missing.map((u) => profileRef(db, u)),
    ))
      if (s.exists) {
        byUid.set(s.id, asProfile(s.id, s.data()!));
        if (((s.get("avoid") as string[]) ?? []).includes(uid)) blocksMe.add(s.id);
      }
    const openGroups: OpenGroup[] = [];
    for (const d of openDocs) {
      const uids = activeMembers(d.data() as MatchDoc);
      if (uids.some((u) => blocksMe.has(u))) continue;
      const members = uids.map((u) => byUid.get(u));
      if (members.every(Boolean)) openGroups.push({ id: d.id, members: members as TasteProfile[] });
    }
    const myGroups = mySnaps
      .filter((s) => s.exists)
      .map((s) => ({ id: s.id, members: activeMembers(s.data() as MatchDoc) }));

    const counts = await loadCounts(db, [
      mine,
      ...candidates,
      ...openGroups.flatMap((g) => g.members),
    ]);
    const result = findGroupFor(mine, candidates, openGroups, myGroups, counts, DEFAULT_T);
    if (!result) return;
    const done =
      "join" in result
        ? await joinGroup(db, result.join, mine, openGroups, counts)
        : await createGroup(
            db,
            [mine, byUid.get(result.create[0])!, byUid.get(result.create[1])!],
            counts,
          );
    if (!done) return; // state changed under us; the next arrival will try again
  }
}

async function joinGroup(
  db: Firestore,
  id: string,
  me: TasteProfile,
  openGroups: OpenGroup[],
  counts: Counts,
) {
  const group = openGroups.find((g) => g.id === id)!;
  return db.runTransaction(async (tx) => {
    const [gs, ps] = await tx.getAll(matchRef(db, id), profileRef(db, me.uid));
    if (!gs.exists || !ps.exists) return false;
    const g = gs.data() as MatchDoc;
    const active = activeMembers(g);
    if (!g.open || g.status !== "active" || active.length >= MAX_GROUP_SIZE) return false;
    if (g.members.includes(me.uid) || ((ps.get("groupCount") as number) ?? 0) >= MAX_GROUPS)
      return false;
    const members = [...group.members, me];
    tx.update(gs.ref, {
      members: FieldValue.arrayUnion(me.uid),
      aliases: makeAliases([...g.members, me.uid], g.aliases),
      shared: sharedArtists(members, counts),
      artistKeys: FieldValue.arrayUnion(...profileKeys(me).artistKeys),
      open: active.length + 1 < MAX_GROUP_SIZE,
    });
    tx.update(ps.ref, { groupIds: FieldValue.arrayUnion(id), groupCount: FieldValue.increment(1) });
    logger.info("joined group", { match: id, size: active.length + 1 });
    return true;
  });
}

async function createGroup(db: Firestore, members: TasteProfile[], counts: Counts) {
  const ref = db.collection("tasteMatches").doc();
  return db.runTransaction(async (tx) => {
    const snaps = await tx.getAll(...members.map((m) => profileRef(db, m.uid)));
    if (
      snaps.some(
        (s) =>
          !s.exists || !s.get("wantGroups") || ((s.get("groupCount") as number) ?? 0) >= MAX_GROUPS,
      )
    )
      return false;
    const uids = members.map((m) => m.uid);
    tx.create(ref, {
      kind: "group",
      members: uids,
      left: [],
      aliases: makeAliases(uids),
      shared: sharedArtists(members, counts),
      artistKeys: [...new Set(members.flatMap((m) => profileKeys(m).artistKeys))],
      status: "active",
      open: true,
      createdAt: FieldValue.serverTimestamp(),
    });
    for (const s of snaps)
      tx.update(s.ref, {
        groupIds: FieldValue.arrayUnion(ref.id),
        groupCount: FieldValue.increment(1),
      });
    logger.info("formed group", { match: ref.id });
    return true;
  });
}
