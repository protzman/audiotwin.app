import {
  NEAR,
  PAIR_KEY_VERSION,
  PAIR_KEY_VERSION_V6,
  PAIR_KEY_VERSION_V61,
  SHARED_FIELDS,
} from "./fields";
import { normalizeText } from "./normalize";
import type { CardInput, City } from "./schema";

type KeyInput = Pick<
  CardInput,
  | "artistA"
  | "artistB"
  | "listeningDecade"
  | "selfAge"
  | "selfStarSign"
  | "selfCity"
  | "twinAge"
  | "twinStarSign"
  | "twinCity"
> & { topGenre?: string }; // accepted but not hashed

/**
 * The exact legacy v5 string both twins hash for the sunset join:
 *   shared slide fields + the two people, each as "age|sign|country", sorted.
 * My "self" person is my twin's "twin" person and vice versa, so sorting makes both keys equal.
 * Cities are NOT in the key — Spotify only shows a nearby city, so they're matched by
 * proximity in the security rules. Ages and signs live only inside this hash (never stored).
 * Artists are order-independent; no genre (Spotify translates it and some slides don't show it).
 */
export function canonicalPairString(card: KeyInput): string {
  const shared = SHARED_FIELDS.map((f) => normalizeText(String(card[f])));
  // Each twin's slide may list the two artists in the opposite order ("from my artist to
  // yours"), so the pair of artists is order-independent.
  const artists = [shared[0], shared[1]].sort();
  shared.splice(0, 2, ...artists);
  const person = (age: number, sign: string, cc: string) =>
    `${age}|${sign.toLowerCase()}|${cc.toUpperCase()}`;
  const people = [
    person(card.selfAge, card.selfStarSign, card.selfCity.cc),
    person(card.twinAge, card.twinStarSign, card.twinCity.cc),
  ].sort();
  return [PAIR_KEY_VERSION, ...shared, ...people].join("|");
}

/** An artist name as the v6.1 key sees it: normalized, with every space removed. */
export const artistKey = (name: string) => normalizeText(name).replace(/ /g, "");

/**
 * v6.1 (default) hashes only exact shared fields and the unordered pair of exact star signs, with
 * spaces removed from artist names. "v6" is the pre-6.1 form (spaces kept), still used to join
 * cards created before v6.1.
 */
export function canonicalV6String(card: KeyInput, version: "v6" | "v6.1" = "v6.1"): string {
  const norm = version === "v6" ? normalizeText : artistKey;
  const artists = [norm(card.artistA), norm(card.artistB)].sort();
  const signs = [card.selfStarSign.toLowerCase(), card.twinStarSign.toLowerCase()].sort();
  const prefix = version === "v6" ? PAIR_KEY_VERSION_V6 : PAIR_KEY_VERSION_V61;
  return [prefix, artists[0], artists[1], String(card.listeningDecade), ...signs].join("|");
}

/** SHA-256 lowercase hex, computed on the device. */
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** SHA-256 hex of the v6.1 canonical string (or the pre-6.1 "v6" one), equal for mirrored twins. */
export const computeV6Key = (card: KeyInput, version: "v6" | "v6.1" = "v6.1") =>
  sha256(canonicalV6String(card, version));

/** Age numbers stay on device; documents contain only hashes for exact/±1 rule checks. */
export async function ageHashes(key: string, selfAge: number, twinAge: number) {
  const ageH = (age: number) => sha256(`${key}|age|${age}`);
  const twinAges = [twinAge - 1, twinAge, twinAge + 1].filter((age) => age >= 1 && age <= 120);
  const [selfAgeH, ...twinAgeHs] = await Promise.all([ageH(selfAge), ...twinAges.map(ageH)]);
  return { selfAgeH, twinAgeHs };
}

/** SHA-256 hex of the canonical string. Both twins compute the same value on their own devices. */
export const computePairKey = (card: KeyInput) => sha256(canonicalPairString(card));

/** The pair document id for a key: one row per match. The "-0" suffix is kept from when keys
 *  had several slots, so existing pairs, chat links and the rules' id check keep working. */
export const pairDocId = (key: string) => `${key}-0`;

export const PAIR_ID_RE = /^[0-9a-f]{64}-[0-9]$/;

/** Same country and within roughly 100 km. Mirrors `near()` in firestore.rules. */
export function isNear(a: City, b: City): boolean {
  const dLat = Math.abs(a.lat - b.lat);
  const dLngRaw = Math.abs(a.lng - b.lng);
  const dLng = Math.min(dLngRaw, 360 - dLngRaw);
  const lngTol = Math.abs(a.lat) <= NEAR.highLat ? NEAR.lng : NEAR.lngHighLat;
  return a.cc === b.cc && dLat <= NEAR.lat && dLng <= lngTol;
}

/** Same proximity bounds as isNear, without requiring cities to share a country. */
export function nearDist(a: City, b: City): boolean {
  const dLat = Math.abs(a.lat - b.lat);
  const dLngRaw = Math.abs(a.lng - b.lng);
  const dLng = Math.min(dLngRaw, 360 - dLngRaw);
  const lngTol = Math.abs(a.lat) <= NEAR.highLat ? NEAR.lng : NEAR.lngHighLat;
  return dLat <= NEAR.lat && dLng <= lngTol;
}
