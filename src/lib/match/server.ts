/**
 * Pure twin-matching logic for the server (functions/src/twin.ts), unit-tested here.
 *
 * New profiles (twinProfiles/{uid}) store plain values, so the rules can change and be re-run
 * without anyone re-uploading. Old cards (pairs with v: 6) only have age hashes: they are tested
 * by checking MY claims against their hashes, never by reversing them.
 */
import { tasteKey } from "../taste/key";
import { ageHashes, computeV6Key, nearDist } from "./pairKey";
import type { City } from "./schema";
import type { Zodiac } from "./fields";

/** The client-written fields of twinProfiles/{uid}. */
export type TwinProfile = {
  artistA: string;
  artistB: string;
  listeningDecade: number;
  topGenre: string;
  selfAge: number;
  selfStarSign: Zodiac;
  selfCity: City;
  twinAge: number;
  twinStarSign: Zodiac;
  twinCity: City;
};

/** The fields of a waiting pairs/{id} that matching an old card needs. */
export type OldPair = {
  id: string;
  v?: number;
  artistA: string;
  artistB: string;
  listeningDecade: number;
  aSelfAgeH?: string;
  aTwinAgeHs?: string[];
  aSelfGeo: City;
  aTwinGeo: City;
};

/** Both artists' taste keys, sorted: the search keys stored on profiles and pairs. */
export const twinArtistKeys = (p: { artistA: string; artistB: string }) =>
  [...new Set([tasteKey(p.artistA), tasteKey(p.artistB)].filter(Boolean))].sort();

/** Optimal string alignment distance: edits, with a swap of two neighbours counted as one. */
export function editDistance(a: string, b: string): number {
  const s = Array.from(a);
  const t = Array.from(b);
  const d: number[][] = Array.from({ length: s.length + 1 }, (_, i) =>
    Array.from({ length: t.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= s.length; i++)
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[s.length][t.length];
}

/** Typos allowed in a name: none for very short ones ("MØ", "Sia"), then 1, then 2. */
export const typoBudget = (key: string) => {
  const n = Array.from(key).length;
  return n <= 4 ? 0 : n <= 8 ? 1 : 2;
};

/** Two artist keys are the same artist, allowing a small typo (judged on the shorter key). */
export const closeArtist = (a: string, b: string) =>
  a === b || editDistance(a, b) <= typoBudget(a.length <= b.length ? a : b);

/**
 * The same two artists, in either order: both exact, or one exact and the other within a small
 * edit distance. Never two typos.
 */
export function artistsMatch(
  mine: { artistA: string; artistB: string },
  theirs: { artistA: string; artistB: string },
): boolean {
  const [a1, a2] = [tasteKey(mine.artistA), tasteKey(mine.artistB)];
  const [b1, b2] = [tasteKey(theirs.artistA), tasteKey(theirs.artistB)];
  if (!a1 || !a2 || !b1 || !b2) return false;
  return (
    (a1 === b1 && closeArtist(a2, b2)) ||
    (a2 === b2 && closeArtist(a1, b1)) ||
    (a1 === b2 && closeArtist(a2, b1)) ||
    (a2 === b1 && closeArtist(a1, b2))
  );
}

/** Each person's slide describes the other: mirrored signs, ages ±1, cities within ~100 km. */
export function twinCompatible(me: TwinProfile, them: TwinProfile): boolean {
  return (
    artistsMatch(me, them) &&
    me.listeningDecade === them.listeningDecade &&
    me.selfStarSign === them.twinStarSign &&
    me.twinStarSign === them.selfStarSign &&
    Math.abs(me.selfAge - them.twinAge) <= 1 &&
    Math.abs(me.twinAge - them.selfAge) <= 1 &&
    nearDist(me.selfCity, them.twinCity) &&
    nearDist(me.twinCity, them.selfCity)
  );
}

/**
 * Is this old (hashed, v6) card my twin's? Its key is recomputed from the card's own artists and
 * decade with my star signs (mirrored, so the sorted pair is the same), then my ages are hashed
 * with that key and checked against the card's hashes, exactly as the security rules did.
 */
export async function matchesOldPair(me: TwinProfile, pair: OldPair): Promise<boolean> {
  if (pair.v !== 6 || !pair.aSelfAgeH || !pair.aTwinAgeHs?.length) return false;
  if (pair.listeningDecade !== me.listeningDecade || !artistsMatch(me, pair)) return false;
  if (!nearDist(me.selfCity, pair.aTwinGeo) || !nearDist(me.twinCity, pair.aSelfGeo)) return false;
  const prefix = pair.id.split("-")[0];
  const card = { ...me, artistA: pair.artistA, artistB: pair.artistB };
  for (const version of ["v6.1", "v6"] as const) {
    const key = await computeV6Key(card, version);
    if (key !== prefix) continue;
    const { selfAgeH, twinAgeHs } = await ageHashes(key, me.selfAge, me.twinAge);
    return twinAgeHs.includes(pair.aSelfAgeH) && pair.aTwinAgeHs.includes(selfAgeH);
  }
  return false;
}
