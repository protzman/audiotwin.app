/**
 * Which Audio Twin slide fields take part in matching, and how.
 *
 * - "shared":   identical on both twins' slides → part of the pair key.
 * - "mirrored": my slide shows my twin's value → signs are sorted into the key; ages and
 *               locations are checked by the rules (age hashes and proximity).
 * - "info":     shown in the app but NOT part of the pair key (unverified on real slides).
 *
 * If real screenshots show a field behaves differently, change its role here.
 */
export const FIELD_ROLES = {
  artistA: "shared",
  artistB: "shared",
  listeningDecade: "shared",
  // Not in either key: Spotify translates it and some slide versions don't show it at all.
  // Still collected (optional) so legacy v4/v3 keys, which hashed it, can be found.
  topGenre: "info",
  // Mirrored: my slide shows my twin's value; their slide shows mine.
  age: "mirrored",
  starSign: "mirrored",
  location: "mirrored", // city proximity is checked by the rules; v6 ignores country
} as const;

export type FieldName = keyof typeof FIELD_ROLES;

/** Shared fields in the fixed order they are hashed. Never reorder: it changes every key. */
export const SHARED_FIELDS = (Object.keys(FIELD_ROLES) as FieldName[]).filter(
  (f) => FIELD_ROLES[f] === "shared",
) as Array<"artistA" | "artistB" | "listeningDecade">;

/** Bump if normalization or the hashed fields change, so old and new keys never collide. */
export const PAIR_KEY_VERSION = "audiotwin-v5";
/** v6 cards created before v6.1; still joined (slot 0) so nobody has to re-enter. */
export const PAIR_KEY_VERSION_V6 = "audiotwin-v6";
/** v6.1: same as v6, but artist names are compared without spaces ("Tate Mc Rae" = "Tate McRae"). */
export const PAIR_KEY_VERSION_V61 = "audiotwin-v6.1";
/**
 * Cities are matched by proximity, not exact id, because Spotify may label you by a nearby
 * bigger city (Falls Church → Washington). Keep these numbers identical to `near()` in firestore.rules.
 */
export const NEAR = { lat: 1.0, lng: 1.3, lngHighLat: 2.6, highLat: 50 } as const;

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

/** Glyphs shown next to the English names, so a translated slide ("Ram", "Bélier") is easy to map. */
export const ZODIAC_SYMBOL: Record<Zodiac, string> = {
  aries: "♈",
  taurus: "♉",
  gemini: "♊",
  cancer: "♋",
  leo: "♌",
  virgo: "♍",
  libra: "♎",
  scorpio: "♏",
  sagittarius: "♐",
  capricorn: "♑",
  aquarius: "♒",
  pisces: "♓",
};

/** Listening Age decades. Spotify can say "100" for very old taste, so the 100s are a choice too. */
export const LISTENING_DECADES = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;

/** EEA + UK + Switzerland: GDPR digital-consent age is up to 16 there, so we require 16+. */
export const STRICT_AGE_COUNTRIES = new Set(
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH".split(
    " ",
  ),
);
export const minimumAge = (countryCode: string) =>
  STRICT_AGE_COUNTRIES.has(countryCode.toUpperCase()) ? 16 : 13;
