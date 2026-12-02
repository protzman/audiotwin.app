import { describe, expect, it } from "vite-plus/test";
import {
  buildChunks,
  chunkName,
  cityKey,
  parseGeoNames,
  searchCities,
  type ChunkEntry,
} from "./cities";

// Real GeoNames rows (trimmed alternate names), 19 tab-separated columns.
const row = (
  id: number,
  name: string,
  ascii: string,
  alts: string,
  lat: number,
  lng: number,
  cc: string,
  admin1: string,
  pop: number,
) =>
  [
    id,
    name,
    ascii,
    alts,
    lat,
    lng,
    "P",
    "PPL",
    cc,
    "",
    admin1,
    "",
    "",
    "",
    pop,
    "",
    "",
    "",
    "",
  ].join("\t");

const tsv = [
  row(2797656, "Gent", "Gent", "GNE,Gand,Ghent,Гент,ghnt", 51.05011, 3.73039, "BE", "VLG", 265086),
  row(4758390, "Falls Church", "Falls Church", "", 38.88233, -77.17109, "US", "VA", 13892),
  row(
    4140963,
    "Washington",
    "Washington",
    "D.C.,Washington DC",
    38.89511,
    -77.03637,
    "US",
    "DC",
    689545,
  ),
  row(4915545, "Washington", "Washington", "", 40.7036, -89.4073, "US", "IL", 16664),
  row(2643743, "London", "London", "Londres", 51.50853, -0.12574, "GB", "ENG", 8961989),
  row(6058560, "London", "London", "", 42.98339, -81.23304, "CA", "08", 422324),
  "# comment",
  "broken\trow",
].join("\n");
const admin1 =
  "BE.VLG\tFlanders\tFlanders\t3337388\nGB.ENG\tEngland\tEngland\t6269131\nCA.08\tOntario\tOntario\t6093943";

const cities = parseGeoNames(tsv, admin1);
const { chunks, split } = buildChunks(cities);
const entries = (q: string) => chunks.get(chunkName(q, new Set(split))!) ?? [];
const search = (q: string) => searchCities(q, entries(q));

describe("parseGeoNames", () => {
  it("keeps valid rows, rounds coordinates, sorts by population, labels regions", () => {
    expect(cities.map((c) => c.id)).toEqual([2643743, 4140963, 6058560, 2797656, 4915545, 4758390]);
    const gent = cities.find((c) => c.id === 2797656)!;
    expect(gent).toMatchObject({
      name: "Gent",
      cc: "BE",
      region: "Flanders",
      lat: 51.05,
      lng: 3.73,
    });
    expect(cities.find((c) => c.id === 4758390)!.region).toBe("VA"); // US uses state codes
  });

  it("keeps only readable alternate names", () => {
    const gent = cities.find((c) => c.id === 2797656)!;
    expect(gent.names).toEqual(["Gent", "Gand", "Ghent"]); // drops "GNE" (code), Cyrillic, "ghnt" (transliteration)
  });
});

describe("chunks", () => {
  it("indexes a city under its alternate-name prefix too", () => {
    expect(entries("Ghent").some((e) => e[0] === 2797656)).toBe(true);
    expect(entries("Gent").some((e) => e[0] === 2797656)).toBe(true);
  });

  it("needs two letters to pick a chunk", () => {
    expect(chunkName("g", new Set())).toBeNull();
    expect(chunkName("Gh", new Set())).toBe("gh");
    expect(chunkName("New York", new Set(["ne"]))).toBe("new");
    expect(chunkName("ne", new Set(["ne"]))).toBe("ne_");
  });

  it("splits oversized chunks one letter deeper", () => {
    const many = Array.from({ length: 400 }, (_, i) => ({
      id: i + 1,
      name: `Sa${String.fromCharCode(97 + (i % 26))}town ${i}`,
      cc: "US",
      region: "",
      lat: 0,
      lng: 0,
      pop: i,
      names: [`Sa${String.fromCharCode(97 + (i % 26))}town ${i}`],
    }));
    const built = buildChunks(many, 2_000);
    expect(built.split).toContain("sa");
    expect(built.chunks.has("sa")).toBe(false);
    for (const [, e] of built.chunks) expect(JSON.stringify(e).length).toBeLessThan(2_000 * 4);
  });
});

describe("searchCities", () => {
  it("finds Gent when you type Ghent, and says why", () => {
    const [hit] = search("ghent");
    expect(hit).toMatchObject({ id: 2797656, name: "Gent", matched: "Ghent", region: "Flanders" });
  });

  it("finds small places", () => {
    expect(search("falls ch")[0]).toMatchObject({ id: 4758390, region: "VA" });
  });

  it("ranks by population and filters by region or country after a comma", () => {
    expect(search("washington").map((c) => c.id)).toEqual([4140963, 4915545]);
    expect(search("washington, il")[0].id).toBe(4915545);
    expect(search("london, canada")[0].id).toBe(6058560);
    expect(search("london, uk")[0].id).toBe(2643743);
  });

  it("ignores accents and case", () => {
    expect(cityKey("Liège")).toBe("liege");
    expect(search("LONDRES")[0].id).toBe(2643743);
  });

  it("returns nothing for an empty query", () => {
    expect(searchCities("", entries("ga") as ChunkEntry[])).toEqual([]);
  });
});
