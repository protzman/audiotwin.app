import { describe, it, expect } from "vite-plus/test";
import { loadCities, parseCitiesTsv, searchCities, type RankedCity } from "./cities";

const cities: RankedCity[] = [
  {
    id: 1,
    name: "São Paulo",
    ascii: "Sao Paulo",
    cc: "BR",
    lat: -23.55,
    lng: -46.64,
    population: 1000,
  },
  { id: 2, name: "Paulo Town", ascii: "Paulo Town", cc: "US", lat: 1, lng: 2, population: 10 },
  { id: 3, name: "São Pedro", ascii: "Sao Pedro", cc: "BR", lat: 1, lng: 2, population: 2000 },
  { id: 4, name: "London", ascii: "London", cc: "GB", lat: 51.5, lng: 0, population: 3000 },
];
describe("searchCities", () => {
  it("normalizes accents and ranks prefixes by population", () => {
    expect(searchCities(" SÃO ", cities).map((c) => c.id)).toEqual([3, 1]);
    expect(searchCities("sao", cities).map((c) => c.id)).toEqual([3, 1]);
  });
  it("ranks a full-name prefix before a more populous word prefix", () => {
    expect(searchCities("pa", cities).map((c) => c.id)).toEqual([2, 1]);
  });
  it("filters country codes and English country names", () => {
    expect(searchCities("sao, br", cities)).toHaveLength(2);
    expect(searchCities("sao, Brazil", cities)).toHaveLength(2);
    expect(searchCities("sao, United States", cities)).toEqual([]);
    expect(searchCities("lon, United Kingdom", cities)[0]?.id).toBe(4);
    expect(searchCities("lon, uk", cities)[0]?.id).toBe(4);
  });
  it("handles empty, missing and limited results without mutating input", () => {
    expect(searchCities("", cities)).toEqual([]);
    expect(searchCities("zzz", cities)).toEqual([]);
    expect(searchCities("sao", cities, 1)).toHaveLength(1);
    expect(searchCities("sao", cities, 0)).toEqual([]);
    expect(cities[0].id).toBe(1);
  });
});
describe("parseCitiesTsv", () => {
  const row = (id: number, pop: number) =>
    [
      id,
      "São Paulo",
      "Sao Paulo",
      "",
      -23.5475,
      -46.6361,
      "P",
      "PPL",
      "BR",
      "",
      "",
      "",
      "",
      "",
      pop,
      "",
      "",
      "America/Sao_Paulo",
      "2026-01-01",
    ].join("\t");
  it("extracts columns, rounds coordinates and sorts by population", () => {
    expect(parseCitiesTsv(`${row(1, 10)}\r\n${row(2, 200)}\n`)).toEqual([
      [2, "São Paulo", "Sao Paulo", "BR", -23.55, -46.64, 200],
      [1, "São Paulo", "Sao Paulo", "BR", -23.55, -46.64, 10],
    ]);
  });
  it("skips comments, incomplete rows and invalid numeric fields", () => {
    expect(
      parseCitiesTsv(
        `# comment\n\nbad\n${row(0, 10)}\n${row(1, -1)}\n${row(2, 1).replace("-23.5475", "NaN")}`,
      ),
    ).toEqual([]);
  });
});

describe("loadCities", () => {
  it("retries failures, shares concurrent requests and preserves ranking fields", async () => {
    const originalFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return new Response(
        calls === 1
          ? "unavailable"
          : JSON.stringify([[1, "São Paulo", "Sao Paulo", "BR", -23.55, -46.64, 1000]]),
        { status: calls === 1 ? 503 : 200 },
      );
    };
    try {
      await expect(loadCities()).rejects.toThrow("Could not load cities");
      const first = loadCities();
      expect(loadCities()).toBe(first);
      expect(await first).toEqual([cities[0]]);
      expect(await loadCities()).toBe(await first);
      expect(calls).toBe(2);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
