import { NEAR, PAIR_KEY_VERSION, SHARED_FIELDS } from "./fields";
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
 * The exact string both twins hash:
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

/** SHA-256 hex of the canonical string. Both twins compute the same value on their own devices. */
export async function computePairKey(card: KeyInput): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalPairString(card));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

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
