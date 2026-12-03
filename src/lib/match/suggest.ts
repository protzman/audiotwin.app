import { artistKey } from "./pairKey";
import TOP_ARTISTS from "./topArtists.json";

/** Edit distance (insert, delete, substitute), early-exiting once it exceeds `max`. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

let known: Array<{ name: string; key: string }> | undefined;

/**
 * "Did you mean …?" for an artist name: the most popular known artist one typo away (two for long
 * names), or null when the name is already a known spelling, too short to judge, or unlike any.
 * Known artists = names many people entered (scripts/top-artists.mjs), so a typo of a popular
 * artist gets caught while the match key itself stays exact.
 */
export function suggestArtist(
  input: string,
  names: readonly string[] = TOP_ARTISTS,
): string | null {
  const key = artistKey(input);
  // Short names are too close to other real artists ("Keshi" vs "Kesha") to guess.
  if (key.length < 6) return null;
  const list =
    names === TOP_ARTISTS
      ? (known ??= TOP_ARTISTS.map((name) => ({ name, key: artistKey(name) })))
      : names.map((name) => ({ name, key: artistKey(name) }));
  if (list.some((a) => a.key === key)) return null;
  const max = key.length >= 10 ? 2 : 1;
  let best: { name: string; d: number } | null = null;
  for (const a of list) {
    const d = editDistance(key, a.key, max);
    if (d <= max && (!best || d < best.d)) best = { name: a.name, d };
  }
  return best?.name ?? null;
}
