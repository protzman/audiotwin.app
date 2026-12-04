import { tasteKey } from "./key";

export type TasteProfile = {
  uid: string;
  topArtists: readonly string[];
  songs: readonly { title: string; artists: readonly string[] }[];
};

type ItemCounts = ReadonlyMap<string, number> | Readonly<Record<string, number>>;

export type Counts = {
  profiles: number;
  artists: ItemCounts;
  songs: ItemCounts;
  /**
   * Cold start: how often each artist appears on twin pairs (artistA/artistB, keyed by tasteKey).
   * Thousands of pairs say what's popular long before there are enough taste profiles to.
   */
  prior?: { pairs: number; artists: ItemCounts };
};

export type ArtistPresence = {
  /** One-based rank, or null for an artist found only in songs. */
  topRank: number | null;
  inSongs: boolean;
};

export type OpenGroup = { id: string; members: readonly TasteProfile[] };
/** Existing memberships need only IDs; no additional profiles have to be loaded. */
export type GroupMembership = { id: string; members: readonly string[] };
export type GroupResult = { join: string } | { create: [string, string] } | null;
/** True when two people must never share a chat (one left or blocked the other). */
export type Avoids = (a: string, b: string) => boolean;
const noAvoids: Avoids = () => false;

/** Provisional: tune this threshold with the dry run before enabling matching. */
export const DEFAULT_T = 5;
const MAINSTREAM_CUTOFF = 0.02;

function itemCount(table: ItemCounts, key: string): number {
  const count =
    table instanceof Map
      ? table.get(key)
      : Object.hasOwn(table, key)
        ? (table as Readonly<Record<string, number>>)[key]
        : undefined;
  return typeof count === "number" && Number.isFinite(count) && count > 0 ? count : 0;
}

/** Unknown/invalid counts supply no rarity evidence; stale counts above N have zero weight. */
export function weight(count: number, n: number): number {
  if (!Number.isFinite(count) || !Number.isFinite(n) || count <= 0 || n <= 0) return 0;
  return Math.max(0, Math.log(n) - Math.log(count));
}

/**
 * An item is never mainstream on fewer than this many profiles: early on, an artist on 3 of 10
 * profiles is 30% but obviously not mainstream. Without this floor nobody could match until
 * there were hundreds of profiles.
 */
export const MAINSTREAM_MIN_COUNT = 10;

function mainstreamShare(count: number, n: number, cutoff = MAINSTREAM_CUTOFF): boolean {
  // Fail closed while counters are absent, rather than treating missing data as niche taste.
  if (count <= 0 || !Number.isFinite(n) || n <= 0) return true;
  return count >= MAINSTREAM_MIN_COUNT && count / n > cutoff;
}

/**
 * Keys are tasteKey values; exactly 2% is outside the mainstream tier (strictly >2%). Mainstream
 * among taste profiles, or among twin pairs (the cold-start prior) when that is known.
 */
export function isMainstream(key: string, counts: Counts, cutoff = MAINSTREAM_CUTOFF): boolean {
  if (mainstreamShare(itemCount(counts.artists, key), counts.profiles, cutoff)) return true;
  const prior = counts.prior;
  if (!prior || !(prior.pairs > 0)) return false;
  const n = itemCount(prior.artists, key);
  return n >= MAINSTREAM_MIN_COUNT && n / prior.pairs > cutoff;
}

/** Only a complete set of five distinct, nonempty artists can make an exact match. */
export function exactKey(topArtists: readonly string[]): string | null {
  const keys = [...new Set(topArtists.map(tasteKey).filter(Boolean))].sort();
  return keys.length === 5 ? keys.join("|") : null;
}

/** Ignore title spacing like artist spacing; keep the primary artist to disambiguate titles. */
export function songKey(title: string, artists: readonly string[]): string {
  return `${tasteKey(title)}|${tasteKey(artists[0] ?? "")}`;
}

/** A topRank plus inSongs records reinforcement from both lists, without counting duplicates. */
export function artistSet(profile: TasteProfile): Map<string, ArtistPresence> {
  const artists = new Map<string, ArtistPresence>();
  profile.topArtists.forEach((name, index) => {
    const key = tasteKey(name);
    if (key && !artists.has(key)) artists.set(key, { topRank: index + 1, inSongs: false });
  });
  for (const song of profile.songs) {
    for (const name of song.artists) {
      const key = tasteKey(name);
      if (!key) continue;
      const presence = artists.get(key);
      if (presence) presence.inSongs = true;
      else artists.set(key, { topRank: null, inSongs: true });
    }
  }
  return artists;
}

export function exactOneQualifies(a: TasteProfile, b: TasteProfile, counts: Counts): boolean {
  const key = exactKey(a.topArtists);
  return (
    key !== null &&
    key === exactKey(b.topArtists) &&
    a.topArtists.some((name) => !isMainstream(tasteKey(name), counts))
  );
}

function songSet(profile: TasteProfile): Map<string, string> {
  const songs = new Map<string, string>();
  for (const song of profile.songs) {
    const primaryArtist = tasteKey(song.artists[0] ?? "");
    // Incomplete OCR/review fields are never evidence of a shared song.
    if (primaryArtist && tasteKey(song.title)) {
      songs.set(songKey(song.title, song.artists), primaryArtist);
    }
  }
  return songs;
}

export function pairScore(
  a: TasteProfile,
  b: TasteProfile,
  counts: Counts,
): { score: number; distinctive: boolean } {
  const artistsA = artistSet(a);
  const artistsB = artistSet(b);
  let score = 0;
  let distinctive = false;

  // Canonical iteration also makes floating-point accumulation symmetric and reproducible.
  for (const key of [...artistsA.keys()].filter((key) => artistsB.has(key)).sort()) {
    const left = artistsA.get(key)!;
    const right = artistsB.get(key)!;
    // Each person's evidence from both lists adds 25%, up to a 1.5x artist weight.
    const reinforcement =
      1 +
      (left.topRank !== null && left.inSongs ? 0.25 : 0) +
      (right.topRank !== null && right.inSongs ? 0.25 : 0);
    score += weight(itemCount(counts.artists, key), counts.profiles) * reinforcement;
    distinctive ||= !isMainstream(key, counts);
    if (left.topRank !== null && right.topRank !== null) {
      // At most 0.1 per artist; #1/#1 gets more than #1/#5 or #5/#5.
      score += 0.1 / Math.max(left.topRank, right.topRank);
    }
  }

  const songsA = songSet(a);
  const songsB = songSet(b);
  for (const key of [...songsA.keys()].filter((key) => songsB.has(key)).sort()) {
    const fans = itemCount(counts.artists, songsA.get(key)!);
    const listeners = itemCount(counts.songs, key);
    // Approximate P(song | artist) with songCount / primaryArtistCount. Then
    // log(fans / listeners) = song IDF - artist IDF, avoiding double counting.
    // Counts are per profile, including all song artists. A hit heard by nearly
    // every fan adds ~0; a deep cut adds weight even under a mainstream artist.
    score += weight(listeners, fans);
    // The song's gate uses that same conditional share, never its global share.
    distinctive ||= !mainstreamShare(listeners, fans);
  }

  return { score, distinctive };
}

export function qualifies(
  a: TasteProfile,
  b: TasteProfile,
  counts: Counts,
  threshold = DEFAULT_T,
): boolean {
  const { score, distinctive } = pairScore(a, b, counts);
  return distinctive && score >= threshold;
}

function groupScore(members: readonly TasteProfile[], counts: Counts, threshold: number) {
  const ordered = [...members].sort((a, b) => compareIds(a.uid, b.uid));
  let total = 0;
  for (let i = 0; i < ordered.length; i++) {
    for (let j = i + 1; j < ordered.length; j++) {
      const { score, distinctive } = pairScore(ordered[i], ordered[j], counts);
      if (!distinctive || !(score >= threshold)) return null;
      total += score;
    }
  }
  return total;
}

function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Join the highest-scoring eligible open group first; otherwise form the best trio.
 * Total score is the sum over every pair in the resulting group. Ties use sorted
 * IDs, independent of input order. Callers supply candidates/members still below
 * their own three-group cap; myGroups enforces the arriving person's cap here.
 */
export function findGroupFor(
  me: TasteProfile,
  candidates: readonly TasteProfile[],
  openGroups: readonly OpenGroup[],
  myGroups: readonly GroupMembership[],
  counts: Counts,
  threshold = DEFAULT_T,
  avoids: Avoids = noAvoids,
): GroupResult {
  if (myGroups.length >= 3) return null;

  const overlaps = (uids: readonly string[]) => {
    const others = new Set(uids.filter((uid) => uid !== me.uid));
    return myGroups.some(
      (group) => new Set(group.members.filter((uid) => others.has(uid))).size >= 2,
    );
  };

  let bestJoin: { id: string; score: number } | null = null;
  for (const group of openGroups) {
    // A join must yield 3–5 distinct people, and cannot rejoin an existing group.
    if (group.members.length < 2 || group.members.length >= 5) continue;
    if (myGroups.some((mine) => mine.id === group.id)) continue;
    const uids = group.members.map((member) => member.uid);
    if (uids.includes(me.uid) || new Set(uids).size !== uids.length || overlaps(uids)) continue;
    if (uids.some((uid) => avoids(me.uid, uid))) continue;
    const score = groupScore([me, ...group.members], counts, threshold);
    if (score === null) continue;
    if (
      bestJoin === null ||
      score > bestJoin.score ||
      (score === bestJoin.score && group.id < bestJoin.id)
    ) {
      bestJoin = { id: group.id, score };
    }
  }
  if (bestJoin) return { join: bestJoin.id };

  const seen = new Set([me.uid]);
  const eligible = candidates
    .filter((candidate) => {
      if (seen.has(candidate.uid) || avoids(me.uid, candidate.uid)) return false;
      seen.add(candidate.uid);
      return true;
    })
    .map((profile) => ({ profile, ...pairScore(me, profile, counts) }))
    .filter(({ score, distinctive }) => distinctive && score >= threshold)
    .sort((a, b) => compareIds(a.profile.uid, b.profile.uid));

  let bestCreate: { uids: [string, string]; score: number } | null = null;
  for (let i = 0; i < eligible.length; i++) {
    for (let j = i + 1; j < eligible.length; j++) {
      const left = eligible[i];
      const right = eligible[j];
      const uids: [string, string] = [left.profile.uid, right.profile.uid];
      if (overlaps(uids) || avoids(left.profile.uid, right.profile.uid)) continue;
      const pair = pairScore(left.profile, right.profile, counts);
      if (!pair.distinctive || !(pair.score >= threshold)) continue;
      const score = left.score + right.score + pair.score;
      // Sorted candidate iteration gives stable UID ordering for tied trios.
      if (bestCreate === null || score > bestCreate.score) bestCreate = { uids, score };
    }
  }
  return bestCreate ? { create: bestCreate.uids } : null;
}

/** The candidates who qualify with me on their own: the only ones a group with me can include. */
export function qualifiers(
  me: TasteProfile,
  candidates: readonly TasteProfile[],
  counts: Counts,
  threshold = DEFAULT_T,
): TasteProfile[] {
  return candidates.filter((c) => c.uid !== me.uid && qualifies(me, c, counts, threshold));
}
