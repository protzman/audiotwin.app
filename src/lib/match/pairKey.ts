import { PAIR_KEY_VERSION, SHARED_FIELDS } from "./fields";
import { normalizeText } from "./normalize";
import type { CardInput } from "./schema";

/** The exact string both twins hash. Exported for tests. */
export function canonicalPairString(
  card: Pick<
    CardInput,
    "artistA" | "artistB" | "listeningDecade" | "topGenre" | "selfCity" | "twinCity"
  >,
): string {
  const shared = SHARED_FIELDS.map((f) => normalizeText(String(card[f])));
  const cities = [card.selfCity.id, card.twinCity.id].sort((a, b) => a - b);
  return [PAIR_KEY_VERSION, ...shared, ...cities].join("|");
}

/** SHA-256 hex of the canonical string. Both twins compute the same value on their own devices. */
export async function computePairKey(
  card: Parameters<typeof canonicalPairString>[0],
): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalPairString(card));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
