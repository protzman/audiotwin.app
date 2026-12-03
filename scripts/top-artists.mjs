// Regenerates src/lib/match/topArtists.json: artist names entered on at least MIN_CARDS cards,
// in their most common spelling. The submit form uses it for "Did you mean …?" suggestions.
// Only artist names are read (they're already stored in plain text on pair docs); nothing else.
//
//   TOKEN=$(gcloud auth print-access-token --account <firebase admin account>) node scripts/top-artists.mjs
import { writeFileSync } from "node:fs";

const PROJECT = "audiotwin-app";
const MIN_CARDS = 3;
/** A spelling is dropped as a typo if a name this many times more common is one or two edits away. */
const TYPO_RATIO = 3;
const OUT = new URL("../src/lib/match/topArtists.json", import.meta.url);

const token = process.env.TOKEN;
if (!token) throw new Error("Set TOKEN (gcloud auth print-access-token)");

// Keep identical to artistKey() in src/lib/match/pairKey.ts (normalizeText + no spaces).
const artistKey = (s) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "")
    .replace(/ /g, "");

function editDistance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/pairs`;
const counts = new Map(); // key -> { n, spellings: Map<display, n> }
let pageToken = "";
do {
  const url = `${base}?pageSize=1000&mask.fieldPaths=artistA&mask.fieldPaths=artistB${pageToken ? `&pageToken=${pageToken}` : ""}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error?.message ?? res.statusText);
  for (const d of body.documents ?? [])
    for (const f of ["artistA", "artistB"]) {
      const raw = d.fields?.[f]?.stringValue?.trim().replace(/\s+/g, " ");
      const key = raw && artistKey(raw);
      if (!key) continue;
      const e = counts.get(key) ?? { n: 0, spellings: new Map() };
      e.n++;
      e.spellings.set(raw, (e.spellings.get(raw) ?? 0) + 1);
      counts.set(key, e);
    }
  pageToken = body.nextPageToken ?? "";
} while (pageToken);

const all = [...counts.entries()].sort((a, b) => b[1].n - a[1].n);
const kept = all.filter(
  ([key, { n }]) =>
    n >= MIN_CARDS &&
    !all.some(([other, o]) => o.n >= n * TYPO_RATIO && editDistance(key, other) <= 2),
);
const names = kept.map(([, { spellings }]) => {
  // Most common spelling; on a tie prefer one with capitals (people type lowercase more often).
  return [...spellings.entries()].sort(
    (a, b) => b[1] - a[1] || Number(/[A-Z]/.test(b[0])) - Number(/[A-Z]/.test(a[0])),
  )[0][0];
});
writeFileSync(OUT, JSON.stringify(names) + "\n");
console.log(`${names.length} artists (from ${counts.size} distinct) → ${OUT.pathname}`);
