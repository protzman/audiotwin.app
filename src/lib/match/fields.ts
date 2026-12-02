/**
 * Which Audio Twin slide fields take part in matching, and how.
 *
 * - "shared":   identical on both twins' slides → part of the pair key.
 * - "mirrored": my slide shows *my twin's* value (location) → handled by sorting the city pair.
 * - "info":     shown in the app but NOT part of the pair key (unverified on real slides).
 *
 * If real screenshots show a field behaves differently, change its role here.
 */
export const FIELD_ROLES = {
  artistA: "shared",
  artistB: "shared",
  listeningDecade: "shared",
  topGenre: "shared",
  starSign: "info",
  joinYear: "info",
  location: "mirrored",
} as const;

export type FieldName = keyof typeof FIELD_ROLES;

/** Shared fields in the fixed order they are hashed. Never reorder: it changes every key. */
export const SHARED_FIELDS = (Object.keys(FIELD_ROLES) as FieldName[]).filter(
  (f) => FIELD_ROLES[f] === "shared",
) as Array<"artistA" | "artistB" | "listeningDecade" | "topGenre">;

/** Bump if normalization or the hashed fields change, so old and new keys never collide. */
export const PAIR_KEY_VERSION = "audiotwin-v1";

export const ZODIAC = [
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces",
] as const;
export type Zodiac = (typeof ZODIAC)[number];

export const LISTENING_DECADES = [10, 20, 30, 40, 50, 60, 70, 80, 90] as const;
