/**
 * Canonical form of a free-text slide field, so both twins hash the same string
 * even if OCR or typing differs in case, accents, punctuation or spacing.
 */
export function normalizeText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // strip combining marks (accents)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ") // punctuation → space (keeps non-Latin letters)
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "");
}
