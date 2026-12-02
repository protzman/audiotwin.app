import { ZODIAC } from "@/lib/match/fields";
import type { OcrResult, TwinFacts } from "@/lib/match/schema";

/*
 * Parses OCR text from the Spotify Wrapped 2026 Audio Twin slides. Real wording (Dec 2026):
 *
 * "How you're connected" slide:
 *   You two hop from oskar med k to Groundation without missing a beat. Your listening ages
 *   are both in the 20s. And you share EDM as a top genre. Woah.
 *
 * Twin profile slide:
 *   Your audio twin is close to / Ghent, Belgium / Age 34  Star sign Capricorn /
 *   Usually listens Afternoon  Joined Spotify October 2024
 *
 * OCR noise seen in practice: merged words ("twinis"), status-bar junk, wrapped lines.
 * Every pattern also accepts nearby wording variants in case other locales/variants differ.
 */

const MONTHS =
  "january|february|march|april|may|june|july|august|september|october|november|december";
const LISTEN_TIMES = "early morning|morning|midday|afternoon|evening|late night|night|all day";

const tidy = (v: string) =>
  v
    .replace(/\s+/g, " ")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .trim();

const title = (v: string) => v.replace(/\b\p{L}/gu, (c) => c.toUpperCase());

export function parseWrappedText(raw: string): OcrResult {
  const result: OcrResult = { fields: {}, confidence: {}, rawText: raw };
  const lines = raw
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[|©®™]/g, " ")
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const text = lines.join(" ");

  // --- shared fields ("How you're connected") ---
  const artists =
    /\b(?:hop|go|went|move|jump|bounce|skip|glide|flow)s?\s+from\s+(.{1,120}?)\s+to\s+(.{1,120}?)\s+without\s+missing\s+a\s+beat/i.exec(
      text,
    ) ?? /\bfrom\s+(.{1,120}?)\s+to\s+(.{1,120}?)\s+without\s+missing/i.exec(text);
  if (artists) {
    const [a, b] = [tidy(artists[1]), tidy(artists[2])];
    if (a && b) {
      result.fields.artistA = a;
      result.fields.artistB = b;
      result.confidence.artistA = result.confidence.artistB = 0.9;
    }
  }

  const decade =
    /listening\s+ages?\s+(?:are|is)\s+(?:both\s+)?in\s+(?:the|your)\s+(\d)0\s*'?s\b/i.exec(text) ??
    /\bboth\s+in\s+(?:the|your)\s+(\d)0\s*'?s\b/i.exec(text);
  if (decade && decade[1] !== "0") {
    result.fields.listeningDecade = Number(decade[1]) * 10;
    result.confidence.listeningDecade = 0.9;
  }

  const genre =
    /\bshare\s+(.{1,60}?)\s+as\s+(?:a|your)\s+top\s+genre/i.exec(text) ??
    /\btop\s+genre\s*(?:is|:)\s*(.{1,60}?)(?:[.!]|$)/i.exec(text);
  if (genre && tidy(genre[1])) {
    result.fields.topGenre = tidy(genre[1]);
    result.confidence.topGenre = genre[0].toLowerCase().startsWith("share") ? 0.9 : 0.6;
  }

  // --- twin profile slide ---
  const closeIdx = lines.findIndex((l) => /\bclose\s*to\b|\btwin\s*is\s*(?:in|near)\b/i.test(l));
  if (closeIdx >= 0) {
    const after = lines[closeIdx].split(/\bclose\s*to\b|\btwin\s*is\s*(?:in|near)\b/i)[1] ?? "";
    const place = tidy(after) || tidy(lines[closeIdx + 1] ?? "");
    // A place looks like "Ghent, Belgium" or "Ghent"; reject OCR junk lines.
    if (place && /^[\p{L}][\p{L} .'-]*(,\s*[\p{L}][\p{L} .'-]*)*$/u.test(place)) {
      result.fields.twinCityText = place;
      result.confidence.twinCityText = 0.9;
    }
  }

  const twin: TwinFacts = {};
  const age = /\bAge\b[^\d]{0,40}?\b(1[3-9]|[2-9]\d)\b/.exec(text);
  if (age) {
    twin.age = Number(age[1]);
    result.confidence.twinAge = 0.8;
  }
  const sign = new RegExp(`\\b(${ZODIAC.join("|")})\\b`, "i").exec(text);
  if (sign) {
    twin.starSign = sign[1].toLowerCase() as TwinFacts["starSign"];
    result.confidence.twinStarSign = /star\s*sign|zodiac/i.test(text) ? 0.9 : 0.5;
  }
  const listens = new RegExp(`usually\\s+listens[\\s\\S]{0,60}?\\b(${LISTEN_TIMES})\\b`, "i").exec(
    text,
  );
  if (listens) {
    twin.listens = title(listens[1].toLowerCase());
    result.confidence.twinListens = 0.8;
  }
  const joined = new RegExp(
    `joined\\s+spotify[\\s\\S]{0,60}?\\b(${MONTHS})\\s+(20\\d\\d)\\b`,
    "i",
  ).exec(text);
  if (joined) {
    twin.joined = `${title(joined[1].toLowerCase())} ${joined[2]}`;
    result.confidence.twinJoined = 0.9;
  }
  if (Object.keys(twin).length) result.fields.twin = twin;

  return result;
}

/** Merge results from several screenshots; the most confident value wins per field. */
export function mergeOcr(results: OcrResult[]): OcrResult {
  const out: OcrResult = { fields: {}, confidence: {}, rawText: "" };
  for (const r of results) {
    out.rawText += (out.rawText ? "\n\n" : "") + r.rawText;
    const f = r.fields;
    const take = (key: keyof OcrResult["confidence"], apply: () => void) => {
      const c = r.confidence[key] ?? 0;
      if (c > (out.confidence[key] ?? -1)) {
        apply();
        out.confidence[key] = c;
      }
    };
    if (f.artistA && f.artistB)
      take("artistA", () => {
        out.fields.artistA = f.artistA;
        out.fields.artistB = f.artistB;
        out.confidence.artistB = r.confidence.artistB;
      });
    if (f.listeningDecade)
      take("listeningDecade", () => (out.fields.listeningDecade = f.listeningDecade));
    if (f.topGenre) take("topGenre", () => (out.fields.topGenre = f.topGenre));
    if (f.twinCityText) take("twinCityText", () => (out.fields.twinCityText = f.twinCityText));
    const t = f.twin ?? {};
    const twin = (out.fields.twin ??= {});
    if (t.age) take("twinAge", () => (twin.age = t.age));
    if (t.starSign) take("twinStarSign", () => (twin.starSign = t.starSign));
    if (t.listens) take("twinListens", () => (twin.listens = t.listens));
    if (t.joined) take("twinJoined", () => (twin.joined = t.joined));
  }
  if (out.fields.twin && !Object.keys(out.fields.twin).length) delete out.fields.twin;
  return out;
}
