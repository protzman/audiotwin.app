import type { City } from "./match/schema.ts";

/**
 * City search, split into small prefix files so a phone downloads ~10–30 KB, not the whole world.
 *
 * public/cities/manifest.json  { split: string[] }  2-letter prefixes that are subdivided into 3 letters
 * public/cities/<prefix>.json  ChunkEntry[]          every city with a name or alternate name starting with <prefix>
 *
 * Alternate names (e.g. "Ghent" for "Gent") are searchable; the city id stays the same, so matching is unaffected.
 */

/** [id, name, cc, region, lat, lng, population, names] — names = "|"-joined names (main + alternates) in this chunk */
export type ChunkEntry = [number, string, string, string, number, number, number, string];
export type CityHit = City & { region: string; population: number; matched?: string };

export const cityKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Compact key used for chunk prefixes ("New York" → "newyork"). */
const compact = (s: string) => cityKey(s).replace(/ /g, "");

export function chunkName(query: string, split: ReadonlySet<string>): string | null {
  const c = compact(query);
  if (c.length < 2) return null;
  let p = c.slice(0, 2);
  while (split.has(p)) {
    if (c.length === p.length) return `${p}_`; // the query is exactly a split prefix
    p = c.slice(0, p.length + 1);
  }
  return p;
}

// ---------- build time ----------

const usableAlt = (alt: string) =>
  alt.length >= 3 &&
  alt.length <= 40 &&
  /^[\x20-\x7E]+$/.test(alt) &&
  /^[A-Z]/.test(alt) && // proper names only; drops lowercase transliterations like "ghnt"
  /[a-z]/.test(alt) && // and all-caps codes like "GNE"
  !/\d/.test(alt);

export type RawCity = {
  id: number;
  name: string;
  cc: string;
  region: string;
  lat: number;
  lng: number;
  pop: number;
  names: string[]; // main name first, then distinct alternates
};

/** Parse GeoNames citiesNNNN.txt (19 tab-separated columns) + admin1CodesASCII.txt. */
export function parseGeoNames(citiesTsv: string, admin1Tsv = ""): RawCity[] {
  const regions = new Map<string, string>();
  for (const line of admin1Tsv.split(/\r?\n/)) {
    const [code, name] = line.split("\t");
    if (code && name) regions.set(code, name);
  }
  const out: RawCity[] = [];
  for (const line of citiesTsv.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith("#")) continue;
    const c = line.split("\t");
    if (c.length < 19) continue;
    const [id, lat, lng, pop] = [Number(c[0]), Number(c[4]), Number(c[5]), Number(c[14])];
    const cc = c[8];
    if (!Number.isInteger(id) || id <= 0 || !c[1] || !/^[A-Z]{2}$/.test(cc)) continue;
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180)
      continue;
    const admin1 = c[10];
    // US states read best as codes (VA, DC); elsewhere use the region name (Flanders).
    const region = cc === "US" ? admin1 : (regions.get(`${cc}.${admin1}`) ?? "");
    const seen = new Set<string>();
    const names: string[] = [];
    for (const n of [c[1], c[2], ...(c[3] ? c[3].split(",") : [])]) {
      const k = cityKey(n);
      if (!k || seen.has(k)) continue;
      if (names.length && !usableAlt(n)) continue;
      seen.add(k);
      names.push(n);
    }
    out.push({
      id,
      name: c[1],
      cc,
      region,
      lat: Math.round(lat * 100) / 100,
      lng: Math.round(lng * 100) / 100,
      pop: Number.isFinite(pop) && pop > 0 ? pop : 0,
      names,
    });
  }
  return out.sort((a, b) => b.pop - a.pop || a.id - b.id);
}

/**
 * Group cities into prefix chunks. Any chunk over `maxBytes` is split one letter deeper
 * (2 → 3 → 4 … letters); `split` lists every prefix that was subdivided.
 */
export function buildChunks(cities: RawCity[], maxBytes = 60_000, maxLen = 6) {
  // Each city's distinct compact names, computed once.
  const keyed = cities.map((city) => ({
    city,
    keys: city.names.map((n) => [compact(n), n] as const).filter(([c]) => c.length >= 2),
  }));

  const chunkFor = (prefix: string): ChunkEntry[] => {
    const entries: ChunkEntry[] = [];
    for (const { city, keys } of keyed) {
      const names = keys.filter(([c]) => c.startsWith(prefix)).map(([, n]) => n);
      if (names.length)
        entries.push([
          city.id,
          city.name,
          city.cc,
          city.region,
          city.lat,
          city.lng,
          city.pop,
          names.join("|"),
        ]);
    }
    return entries;
  };

  // Bucket by 2-letter prefix first, then refine only the oversized buckets.
  const twoLetter = new Set(keyed.flatMap(({ keys }) => keys.map(([c]) => c.slice(0, 2))));
  const split: string[] = [];
  const chunks = new Map<string, ChunkEntry[]>();
  const queue = [...twoLetter];
  while (queue.length) {
    const prefix = queue.pop()!;
    const entries = chunkFor(prefix);
    if (!entries.length) continue;
    if (JSON.stringify(entries).length > maxBytes && prefix.length < maxLen) {
      split.push(prefix);
      const next = new Set<string>();
      for (const { keys } of keyed)
        for (const [c] of keys)
          if (c.startsWith(prefix) && c.length > prefix.length)
            next.add(c.slice(0, prefix.length + 1));
      // Names exactly equal to the prefix (e.g. "ba") live in the prefix's own "exact" chunk.
      const exact = entries.filter((e) => e[7].split("|").some((n) => compact(n) === prefix));
      if (exact.length) chunks.set(`${prefix}_`, exact);
      queue.push(...next);
    } else chunks.set(prefix, entries);
  }
  return { split: split.sort(), chunks };
}

// ---------- runtime ----------

const toHit = (e: ChunkEntry): CityHit => ({
  id: e[0],
  name: e[1],
  cc: e[2],
  region: e[3],
  lat: e[4],
  lng: e[5],
  population: e[6],
});

let manifest: Promise<Set<string>> | undefined;
const chunkCache = new Map<string, Promise<ChunkEntry[]>>();

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url}`);
  return (await res.json()) as T;
}

export function loadManifest(): Promise<Set<string>> {
  manifest ??= fetchJson<{ split: string[] }>("/cities/manifest.json")
    .then((m) => new Set(m.split))
    .catch((e: unknown) => {
      manifest = undefined;
      throw e;
    });
  return manifest;
}

/** Load the chunk for a query (null when the query is too short to pick a chunk). */
export async function loadChunkFor(query: string): Promise<ChunkEntry[] | null> {
  const name = chunkName(query.split(",")[0] ?? "", await loadManifest());
  if (!name) return null;
  let p = chunkCache.get(name);
  if (!p) {
    p = fetchJson<ChunkEntry[]>(`/cities/${name}.json`).catch((e: unknown) => {
      // A missing chunk just means no city starts with these letters.
      if (e instanceof Error && e.message.startsWith("Could not load")) return [];
      chunkCache.delete(name);
      throw e;
    });
    chunkCache.set(name, p);
  }
  return p;
}

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });

/** Rank chunk entries for a query like "ghent", "falls ch", or "washington, dc". */
export function searchCities(query: string, entries: readonly ChunkEntry[], limit = 8): CityHit[] {
  const [rawName, ...rest] = query.split(",");
  const q = cityKey(rawName ?? "");
  const where = cityKey(rest.join(" "));
  if (!q) return [];

  const scored: Array<{ hit: CityHit; score: number }> = [];
  for (const e of entries) {
    const hit = toHit(e);
    if (
      where &&
      ![hit.cc, hit.region, countryNames.of(hit.cc) ?? "", hit.cc === "GB" ? "uk" : ""].some(
        (w) => w && cityKey(w).startsWith(where),
      )
    )
      continue;
    let score = -1;
    let matched: string | undefined;
    for (const n of e[7].split("|")) {
      const k = cityKey(n);
      const isMain = cityKey(hit.name) === k;
      const s = k.startsWith(q)
        ? isMain
          ? 0
          : 1
        : k.split(" ").some((w) => w.startsWith(q))
          ? 2
          : -1;
      if (s >= 0 && (score < 0 || s < score)) {
        score = s;
        matched = isMain ? undefined : n;
      }
    }
    if (score >= 0) scored.push({ hit: { ...hit, matched }, score });
  }
  // Exact name matches first, then by population.
  return scored
    .sort((a, b) => {
      const ea = cityKey(a.hit.matched ?? a.hit.name) === q ? 0 : 1;
      const eb = cityKey(b.hit.matched ?? b.hit.name) === q ? 0 : 1;
      return (
        ea - eb || a.score - b.score || b.hit.population - a.hit.population || a.hit.id - b.hit.id
      );
    })
    .slice(0, limit)
    .map((s) => s.hit);
}
