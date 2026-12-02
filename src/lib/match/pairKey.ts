import { NEAR, PAIR_KEY_VERSION, PAIR_SLOTS, SHARED_FIELDS } from "./fields";
import { normalizeText } from "./normalize";
import type { CardInput, City } from "./schema";

type KeyInput = Pick<
  CardInput,
  "artistA" | "artistB" | "listeningDecade" | "topGenre" | "selfCity" | "twinCity"
>;

/**
 * The exact string both twins hash: shared slide fields + the (sorted) pair of countries.
 * Cities are NOT in the key — they're matched by proximity in the security rules.
 */
export function canonicalPairString(card: KeyInput): string {
  const shared = SHARED_FIELDS.map((f) => normalizeText(String(card[f])));
  const countries = [card.selfCity.cc, card.twinCity.cc].map((c) => c.toUpperCase()).sort();
  return [PAIR_KEY_VERSION, ...shared, ...countries].join("|");
}

/** SHA-256 hex of the canonical string. Both twins compute the same value on their own devices. */
export async function computePairKey(card: KeyInput): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalPairString(card));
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
