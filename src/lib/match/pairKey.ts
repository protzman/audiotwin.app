import {
  LEGACY_PAIR_KEY_VERSIONS,
  NEAR,
  PAIR_KEY_VERSION,
  PAIR_SLOTS,
  SHARED_FIELDS,
  type PairKeyVersion,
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
> & { topGenre?: string };

/**
 * The exact string both twins hash:
 *   shared slide fields + the two people, each as "age|sign|country", sorted.
 * My "self" person is my twin's "twin" person and vice versa, so sorting makes both keys equal.
 * Cities are NOT in the key — Spotify only shows a nearby city, so they're matched by
 * proximity in the security rules. Ages and signs live only inside this hash (never stored).
 *
 * v5 (current): artists (order-independent) + decade. No genre: Spotify translates it and
 * some slide versions don't show it. v4 added the genre; v3 also kept the typed artist order.
 */
export function canonicalPairString(card: KeyInput, version: PairKeyVersion = "v5"): string {
  const shared = SHARED_FIELDS.map((f) => normalizeText(String(card[f])));
  // Each twin's slide may list the two artists in the opposite order ("from my artist to
  // yours"), so the pair of artists is order-independent. v3 kept the typed order.
  if (version !== "v3") {
    const artists = [shared[0], shared[1]].sort();
    shared.splice(0, 2, ...artists);
  }
  if (version !== "v5") shared.push(normalizeText(card.topGenre ?? ""));
  const person = (age: number, sign: string, cc: string) =>
    `${age}|${sign.toLowerCase()}|${cc.toUpperCase()}`;
  const people = [
    person(card.selfAge, card.selfStarSign, card.selfCity.cc),
    person(card.twinAge, card.twinStarSign, card.twinCity.cc),
  ].sort();
  const prefix = version === "v5" ? PAIR_KEY_VERSION : LEGACY_PAIR_KEY_VERSIONS[version];
  return [prefix, ...shared, ...people].join("|");
}

/** SHA-256 hex of the canonical string. Both twins compute the same value on their own devices. */
export async function computePairKey(
  card: KeyInput,
  version: PairKeyVersion = "v5",
): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalPairString(card, version));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Document ids for every slot of a key. */
export const slotIds = (key: string) => Array.from({ length: PAIR_SLOTS }, (_, i) => `${key}-${i}`);

export const PAIR_ID_RE = /^[0-9a-f]{64}-[0-9]$/;

/** Same country and within roughly 100 km. Mirrors `near()` in firestore.rules. */
export function isNear(a: City, b: City): boolean {
  const dLat = Math.abs(a.lat - b.lat);
  const dLngRaw = Math.abs(a.lng - b.lng);
  const dLng = Math.min(dLngRaw, 360 - dLngRaw);
  const lngTol = Math.abs(a.lat) <= NEAR.highLat ? NEAR.lng : NEAR.lngHighLat;
  return a.cc === b.cc && dLat <= NEAR.lat && dLng <= lngTol;
}

/**
 * Keys to look for a waiting twin under: the current (v5) key first, then — only if a genre
 * was entered — the legacy v4 key and v3 keys in both artist orders, so cards submitted
 * before v5 (which hashed the genre) can still be joined. New pairs always use keys[0].
 */
export async function candidateKeys(card: KeyInput): Promise<string[]> {
  const keys = [await computePairKey(card)];
  if (normalizeText(card.topGenre ?? "")) {
    const swapped = { ...card, artistA: card.artistB, artistB: card.artistA };
    keys.push(
      ...(await Promise.all([
        computePairKey(card, "v4"),
        computePairKey(card, "v3"),
        computePairKey(swapped, "v3"),
      ])),
    );
  }
  return [...new Set(keys)];
}

/**
 * Wrapped slides were made around 3 Dec 2026 and never change, so the age on my slide for my
 * twin is fixed — but the age someone types for themselves may be one higher if they've had a
 * birthday since. To still meet, the joiner also tries: their own age − 1, and their twin's
 * age + 1 (the waiting twin may have typed theirs one high), and both. Legacy keys are only
 * tried with the exact ages, to keep the number of join attempts down.
 */
export async function joinKeys(card: KeyInput): Promise<string[]> {
  const keys = await candidateKeys(card);
  const variants = [
    { selfAge: card.selfAge - 1, twinAge: card.twinAge },
    { selfAge: card.selfAge, twinAge: card.twinAge + 1 },
    { selfAge: card.selfAge - 1, twinAge: card.twinAge + 1 },
  ].filter((v) => v.selfAge >= 1 && v.twinAge <= 120);
  for (const v of variants) keys.push(await computePairKey({ ...card, ...v }));
  return [...new Set(keys)];
}
