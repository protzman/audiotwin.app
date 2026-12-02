import { ZODIAC } from "@/lib/match/fields";
import type { OcrResult } from "@/lib/match/schema";

function clean(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .trim();
}

/** Parse only contextual slide text; missing or uncertain fields stay editable. */
export function parseWrappedText(raw: string): OcrResult {
  const result: OcrResult = { fields: {}, confidence: {}, rawText: raw };
  const lines = raw
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[|©]/g, " ");
  const text = lines.replace(/\s+/g, " ").trim();
  function put<K extends keyof OcrResult["fields"]>(
    key: K,
    value: OcrResult["fields"][K],
    confidence = 0.9,
  ) {
    if (value !== undefined && value !== "") {
      result.fields[key] = value;
      result.confidence[key] = confidence;
    }
  }
  const artists =
    /\b(go\s+)?from\s+(.{1,160}?)\s+to\s+(.{1,160}?)\s+(?:without\s+)?missing\s+a\s+beat\b/i.exec(
      text,
    );
  if (artists) {
    put("artistA", clean(artists[2]), artists[1] ? 0.9 : 0.5);
    put("artistB", clean(artists[3]), artists[1] ? 0.9 : 0.5);
  }
  const decade = /\blistening\s+age\b[^!?]{0,45}?\b([1-9]0)['’]?s\b/i.exec(text);
  const both = /\bboth\s+in\s+your\s+([1-9]0)['’]?s\b/i.exec(text);
  if (decade || both) put("listeningDecade", Number((decade ?? both)![1]), decade ? 0.9 : 0.5);
  const genre = /\btop\s+genre\s*(?::|\bis\b)\s*([^\n\r.!?]+)/i.exec(lines);
  const genreHeading = /\btop\s+genre\s*\n\s*([^\n\r]+)/i.exec(lines);
  if (genre || genreHeading) put("topGenre", clean((genre ?? genreHeading)![1]), genre ? 0.9 : 0.5);
  const placeEnd =
    "(?=\\s+(?:your|you|they|who|and|both|top|star|zodiac|joined|since|listening)\\b|[.!?;\\n\\r]|$)";
  const city = new RegExp(
    "\\byour\\s+audio\\s+twin\\s+is\\s+in\\s+(.{1,120}?)" + placeEnd,
    "i",
  ).exec(lines);
  const lives = new RegExp("\\blives\\s+in\\s+(.{1,120}?)" + placeEnd, "i").exec(lines);
  const from = new RegExp(
    "\\baudio\\s+twin[\\s\"':,-]*(?:(?:is|comes|hails)\\s+)?from\\s+(.{1,120}?)" + placeEnd,
    "i",
  ).exec(lines);
  if (city || lives || from)
    put("twinCityText", clean((city ?? lives ?? from)![1]), city ? 0.9 : 0.5);
  for (const sign of ZODIAC) {
    const contextual = new RegExp(
      `\\b(?:star\\s+sign|sign|zodiac)\\s*(?:(?:is|:|=|-)\\s*)?${sign}\\b|\\b${sign}\\s+(?:star\\s+sign|sign|zodiac)\\b`,
      "i",
    );
    const lone = new RegExp(`^\\s*${sign}[\\s.!✨♈-♓]*$`, "im");
    if (contextual.test(text) || lone.test(lines)) {
      put("starSign", sign, contextual.test(text) ? 0.9 : 0.5);
      break;
    }
  }
  const joined = /\bjoined\s+(?:spotify\s+)?in\s+(20\d{2})\b/i.exec(text);
  const since = /\bsince\s+(20\d{2})\b/i.exec(text);
  const year = Number((joined ?? since)?.[1]);
  if (year >= 2006 && year <= 2026) put("joinYear", year, joined ? 0.9 : 0.5);
  return result;
}
