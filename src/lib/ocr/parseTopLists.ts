/**
 * Parses OCR text of the Wrapped "Top artists" and "Top songs" slides into a taste draft.
 * Slide type is detected by structure, not heading text, so translated slides work:
 * - Top artists: five consecutive numbered lines "1 Name" … "5 Name".
 * - Top songs: title line + artist line pairs (rank and album art turn into junk on the left).
 * Anything missed stays empty in the review form.
 */
import { splitArtists } from "@/lib/taste/draft";

export type TopListsResult = {
  artists?: string[];
  songs?: { title: string; artists: string[] }[];
};

const NUMBERED = /^\s*([1-5])[.)]?\s+(.+?)\s*$/;
/** Phone and Spotify chrome that is never a title or artist. */
const CHROME =
  /^(next|share this story|top ?\d+|spotify\.com\/wrapped|weiter|siguiente|story teilen|compartir)$/i;
/** Heading of the songs slide in the languages we serve; optional, only used to skip chrome. */
const SONGS_HEADING = /\b(top songs|canciones|songs)\b/i;

/** "ForeverisNotThatLong" → "Foreveris Not That Long"; matching ignores spaces anyway. */
const unglue = (s: string) => s.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2");

/** A real word, possibly ending a credit ("Siamese," in "Siamese, Alice Boman"). */
const isWordToken = (tok: string) => /^[\p{L}'’&.-]+,?$/u.test(tok) && /\p{L}{3}/u.test(tok);

/**
 * Drop leading junk tokens (rank digits, album-art noise like `7 Yd`, `1: |`, `TR >)`) until the
 * first real word of 3+ letters. Short real first words ("Oh", "MØ") are lost; the form shows it.
 */
function stripLeadingJunk(line: string): string {
  const toks = line.trim().split(/\s+/);
  const start = toks.findIndex(isWordToken);
  if (start < 0) return "";
  return toks
    .slice(start)
    .join(" ")
    .replace(/[\s|>{}=\]_]+$/, "")
    .trim();
}

function cleanName(s: string) {
  return unglue(s.replace(/^[‘'"“|]+|[’'"”|]+$/g, "").trim());
}

function parseArtists(lines: string[]): string[] | undefined {
  for (let i = 0; i + 5 <= lines.length; i++) {
    const run = lines.slice(i, i + 5).map((l) => NUMBERED.exec(l));
    if (run.every((m, j) => m && Number(m[1]) === j + 1)) {
      const names = run.map((m) => cleanName(m![2]));
      // A songs slide can also start lines with 1..5, but never five consecutive ones.
      if (names.every((n) => /\p{L}{2}/u.test(n))) return names;
    }
  }
  return undefined;
}

function parseSongs(lines: string[]): TopListsResult["songs"] {
  const heading = lines.findIndex((l) => SONGS_HEADING.test(l));
  const body = (heading >= 0 ? lines.slice(heading + 1) : lines)
    .filter((l) => !l.includes("•")) // the "now playing" pill repeats song #1
    .map(stripLeadingJunk)
    .filter((l) => l && !CHROME.test(l));
  if (body.length < 2) return undefined;
  const songs: { title: string; artists: string[] }[] = [];
  for (let i = 0; i + 1 < body.length && songs.length < 5; i += 2) {
    // Spotify credits collaborators with commas; "&" is part of names like "Simon & Garfunkel".
    const artists = splitArtists(body[i + 1].replace(/\s+(?:feat\.?|ft\.?)\s+/gi, ", "))
      .map(cleanName)
      .filter(Boolean);
    songs.push({ title: cleanName(body[i]), artists });
  }
  return songs;
}

export function parseTopListsText(raw: string): TopListsResult {
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  const artists = parseArtists(lines);
  if (artists) return { artists };
  const songs = parseSongs(lines);
  return songs ? { songs } : {};
}

/** Combine both slides (any order); the first slide of each kind wins. */
export function mergeTopLists(results: TopListsResult[]): TopListsResult {
  return {
    artists: results.find((r) => r.artists)?.artists,
    songs: results.find((r) => r.songs)?.songs,
  };
}
