/**
 * Comparison key for an artist name or song title in taste matching. Twin keys keep using
 * artistKey() in src/lib/match/pairKey.ts: changing that would change everyone's pair hash.
 *
 * Like artistKey (case, accents, punctuation, spaces and a leading "the" ignored), except:
 * - Only Latin, Greek and Cyrillic letters lose their accents. Elsewhere the marks are part of the
 *   letter: Devanagari vowel signs and Japanese voicing marks tell different names apart.
 * - A name made only of symbols ("!!!", "†‡†", "▲") still gets a key, from its code points, so it
 *   can be saved and matched.
 */
const STRIPS_ACCENTS = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u;
const MARK = /\p{M}/u;

export function tasteKey(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  let decomposed = "";
  let base = "";
  for (const ch of trimmed.normalize("NFKD")) {
    if (MARK.test(ch)) {
      if (!STRIPS_ACCENTS.test(base)) decomposed += ch;
      continue;
    }
    base = ch;
    decomposed += ch;
  }
  const key = decomposed
    .normalize("NFC")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "")
    .replace(/ /g, "");
  if (key) return key;
  // Symbols only. Code points keep the key safe inside a Firestore document id.
  const points = Array.from(trimmed.replace(/\s+/g, ""), (c) => c.codePointAt(0)!.toString(16));
  return `~${points.join("-")}`;
}
