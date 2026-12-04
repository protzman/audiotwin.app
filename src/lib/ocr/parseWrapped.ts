import { ZODIAC, type Zodiac } from "@/lib/match/fields";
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
 *
 * Spanish and German: the zodiac names, labels (Edad / Alter, Signo / Sternzeichen) and months
 * are fixed vocabulary. Spotify's sentences around the artists, decade and place are NOT yet
 * confirmed from real screenshots: those patterns are best guesses, deliberately loose, with
 * lower confidence. Once real Spanish/German screenshots exist, add them as fixtures and tighten.
 */

const MONTHS = [
  "january|february|march|april|may|june|july|august|september|october|november|december",
  "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre",
  "januar|februar|m(?:ä|a|ae)rz|april|mai|juni|juli|august|september|oktober|november|dezember",
].join("|");
const LISTEN_TIMES = [
  "early morning|morning|midday|afternoon|evening|late night|night|all day",
  "todo el d[íi]a|madrugada|ma[ñn]ana|mediod[íi]a|tarde|noche",
  "den ganzen tag|fr[üu]hmorgens|vormittags?|nachmittags?|mittags?|morgens|abends|n[äa]chts|vormittag|nachmittag|mittag|morgen|abend|nacht",
].join("|");

/** Star-sign names as they appear on slides, without accents, mapped to the canonical sign. */
const SIGN_NAMES: Record<string, Zodiac> = {
  ...Object.fromEntries(ZODIAC.map((z) => [z, z])),
  // Spanish
  tauro: "taurus",
  geminis: "gemini",
  escorpio: "scorpio",
  escorpion: "scorpio",
  sagitario: "sagittarius",
  capricornio: "capricorn",
  acuario: "aquarius",
  piscis: "pisces",
  // German
  widder: "aries",
  stier: "taurus",
  zwillinge: "gemini",
  krebs: "cancer",
  lowe: "leo",
  loewe: "leo",
  jungfrau: "virgo",
  waage: "libra",
  skorpion: "scorpio",
  schutze: "sagittarius",
  schuetze: "sagittarius",
  steinbock: "capricorn",
  wassermann: "aquarius",
  fische: "pisces",
};
/** Everyday German words: only trusted right after a "Sternzeichen" label. */
const AMBIGUOUS_SIGNS = new Set([
  "stier",
  "krebs",
  "lowe",
  "loewe",
  "waage",
  "fische",
  "jungfrau",
  "zwillinge",
  "schutze",
  "schuetze",
]);
const SIGN_LABEL = /star\s*sign|zodiac|signo(?:\s+zodiacal)?|sternzeichen/;

const tidy = (v: string) =>
  v
    .replace(/\s+/g, " ")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .trim();

/** Capitalise each word ("late night" → "Late Night", "mañana" → "Mañana"). */
const title = (v: string) => v.replace(/(?<!\p{L})\p{L}/gu, (c) => c.toUpperCase());

/** Lowercase without accents, for vocabulary lookups ("Géminis" → "geminis", "Löwe" → "lowe"). */
const fold = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** An artist capture that is really a number ("zwischen 20 und 29") isn't an artist. */
const looksLikeArtist = (v: string) => !!v && !/^\d+$/.test(v);

export function parseWrappedText(raw: string): OcrResult {
  const result: OcrResult = { fields: {}, confidence: {}, rawText: raw };
  const lines = raw
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”„«»]/g, '"')
    .replace(/[|©®™]/g, " ")
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const text = lines.join(" ");

  // --- shared fields ("How you're connected") ---
  const artistPatterns: [RegExp, number][] = [
    [
      /\b(?:hop|go|went|move|jump|bounce|skip|glide|flow)s?\s+from\s+(.{1,120}?)\s+to\s+(.{1,120}?)\s+without\s+missing\s+a\s+beat/i,
      0.9,
    ],
    [/\bfrom\s+(.{1,120}?)\s+to\s+(.{1,120}?)\s+without\s+missing/i, 0.9],
    // Spanish guess: "… pasan de X a Y sin perder el ritmo". X can't contain another " de ".
    [
      /(?<!\p{L})de\s+((?:(?!(?<!\p{L})de\s).){1,120}?)\s+a\s+(.{1,120}?),?\s+sin\s+(?:perder|saltar|fallar|romper|bajar)/iu,
      0.6,
    ],
    // German guess: "… springt ihr von X zu Y, ohne aus dem Takt zu kommen".
    [
      /(?<!\p{L})von\s+((?:(?!(?<!\p{L})von\s).){1,120}?)\s+(?:zu|bis)\s+(.{1,120}?),?\s+ohne(?!\p{L})/iu,
      0.6,
    ],
    // Either language, if Spotify says "between X and Y" instead.
    [
      /(?<!\p{L})(?:entre|zwischen)\s+(.{1,60}?)\s+(?:y|e|und)\s+(.{1,60}?)(?=[.!,]|\s+(?:sin|ohne|hin)(?!\p{L})|$)/iu,
      0.5,
    ],
  ];
  for (const [pattern, confidence] of artistPatterns) {
    const m = pattern.exec(text);
    if (!m) continue;
    const [a, b] = [tidy(m[1]), tidy(m[2])];
    if (looksLikeArtist(a) && looksLikeArtist(b)) {
      result.fields.artistA = a;
      result.fields.artistB = b;
      result.confidence.artistA = result.confidence.artistB = confidence;
      break;
    }
  }

  const decade =
    /listening\s+ages?\s+(?:are|is)\s+(?:both\s+)?in\s+(?:the|your)\s+(10|\d)0\s*'?s\b/i.exec(
      text,
    ) ??
    /\bboth\s+in\s+(?:the|your)\s+(10|\d)0\s*'?s\b/i.exec(text) ??
    // Spanish / German guess: a "listening age" phrase, then "los 20" / "20er" / "20ern".
    /(?:edad(?:es)?\s+(?:de\s+escucha|musical(?:es)?)|h[öo]r-?\s*alter)[\s\S]{0,60}?(?<!\d)(10|[1-9])0(?:\s*'?s\b|er|\b)/i.exec(
      text,
    );
  if (decade && decade[1] !== "0") {
    result.fields.listeningDecade = Number(decade[1]) * 10;
    result.confidence.listeningDecade = /^(?:listening|both)/i.test(decade[0]) ? 0.9 : 0.7;
  }

  const genre =
    /\bshare\s+(.{1,60}?)\s+as\s+(?:a|your)\s+top\s+genre/i.exec(text) ??
    /\btop\s+genre\s*(?:is|:)\s*(.{1,60}?)(?:[.!]|$)/i.exec(text) ??
    /\bcompart\w*\s+(.{1,60}?)\s+como\s+(?:su\s+|tu\s+)?g[ée]nero/i.exec(text) ??
    /(?<!\p{L})(?:teilt|habt)\s+(?:ihr\s+)?(?:beide\s+)?(.{1,60}?)\s+als\s+(?:euer\s+|eures\s+|gemeinsames\s+)*(?:top-?\s*|lieblings-?\s*)?genre/iu.exec(
      text,
    );
  if (genre && tidy(genre[1])) {
    result.fields.topGenre = tidy(genre[1]);
    result.confidence.topGenre = genre[0].toLowerCase().startsWith("share") ? 0.9 : 0.6;
  }

  // --- twin profile slide ---
  const CLOSE =
    /\bclose\s*to\b|\btwin\s*is\s*(?:in|near)\b|(?<!\p{L})cerca\s+de(?!\p{L})|(?<!\p{L})in\s+der\s+n(?:ä|a|ae)he\s+von(?!\p{L})/iu;
  const closeIdx = lines.findIndex((l) => CLOSE.test(l));
  if (closeIdx >= 0) {
    const after = lines[closeIdx].split(CLOSE)[1] ?? "";
    const place = tidy(after) || tidy(lines[closeIdx + 1] ?? "");
    // A place looks like "Ghent, Belgium" or "Ghent"; reject OCR junk lines.
    if (place && /^[\p{L}][\p{L} .'-]*(,\s*[\p{L}][\p{L} .'-]*)*$/u.test(place)) {
      result.fields.twinCityText = place;
      result.confidence.twinCityText = 0.9;
    }
  }

  const twin: TwinFacts = {};
  const age = /(?<!\p{L})(?:Age|Edad|Alter)(?!\p{L})[^\d]{0,40}?\b(1[3-9]|[2-9]\d)\b/u.exec(text);
  if (age) {
    twin.age = Number(age[1]);
    result.confidence.twinAge = 0.8;
  }

  const folded = fold(text);
  const names = Object.keys(SIGN_NAMES).join("|");
  const labelled = new RegExp(
    `(?:${SIGN_LABEL.source})[^\\p{L}]{0,10}(${names})(?!\\p{L})`,
    "u",
  ).exec(folded);
  const anywhere = [...folded.matchAll(new RegExp(`(?<!\\p{L})(${names})(?!\\p{L})`, "gu"))].find(
    (m) => !AMBIGUOUS_SIGNS.has(m[1]),
  );
  const sign = labelled ?? anywhere;
  if (sign) {
    twin.starSign = SIGN_NAMES[sign[1]];
    result.confidence.twinStarSign = labelled || SIGN_LABEL.test(folded) ? 0.9 : 0.5;
  }

  const listens = new RegExp(
    `(?:usually\\s+listens|suele\\s+escuchar|escucha\\s+(?:normalmente|sobre\\s+todo|m[áa]s)|h[öo]rt\\s+(?:meistens|meist|vor\\s+allem|am\\s+liebsten|normalerweise))[\\s\\S]{0,60}?(?<!\\p{L})(${LISTEN_TIMES})(?!\\p{L})`,
    "iu",
  ).exec(text);
  if (listens) {
    twin.listens = title(listens[1].toLowerCase());
    result.confidence.twinListens = 0.8;
  }
  const joined = new RegExp(
    `(?:joined\\s+spotify|se\\s+uni[óo]\\s+a\\s+spotify|en\\s+spotify\\s+desde|bei\\s+spotify\\s+seit|spotify\\s+beigetreten|dabei\\s+seit)[\\s\\S]{0,60}?(?<!\\p{L})(${MONTHS})\\s+(?:de\\s+)?(20\\d\\d)\\b`,
    "iu",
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
