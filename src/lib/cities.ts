import type { City } from "./match/schema.ts";

export type CityTuple = [number, string, string, string, number, number, number];
export type RankedCity = City & { ascii: string; population: number };

/** Parse the standard 19-column GeoNames export; reject malformed records. */
export function parseCitiesTsv(input: string): CityTuple[] {
  return input
    .split(/\r?\n/)
    .flatMap((line): CityTuple[] => {
      if (!line.trim() || line.startsWith("#")) return [];
      const c = line.split("\t");
      const [id, lat, lng, pop] = [Number(c[0]), Number(c[4]), Number(c[5]), Number(c[14])];
      if (
        c.length < 19 ||
        !Number.isInteger(id) ||
        id <= 0 ||
        !c[1] ||
        !/^[A-Z]{2}$/.test(c[8]) ||
        !Number.isFinite(lat) ||
        Math.abs(lat) > 90 ||
        !Number.isFinite(lng) ||
        Math.abs(lng) > 180 ||
        !Number.isInteger(pop) ||
        pop < 0
      )
        return [];
      return [
        [
          id,
          c[1],
          c[2] || c[1],
          c[8],
          Math.round(lat * 100) / 100,
          Math.round(lng * 100) / 100,
          pop,
        ],
      ];
    })
    .sort((a, b) => b[6] - a[6] || a[0] - b[0]);
}

let pending: Promise<RankedCity[]> | undefined;
export function loadCities(): Promise<RankedCity[]> {
  pending ??= fetch("/cities.json")
    .then(async (response) => {
      if (!response.ok) throw new Error("Could not load cities");
      const tuples = (await response.json()) as CityTuple[];
      return tuples.map(([id, name, ascii, cc, lat, lng, population]) => ({
        id,
        name,
        ascii,
        cc,
        lat,
        lng,
        population,
      }));
    })
    .catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
  return pending;
}

const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const countries = new Intl.DisplayNames(["en"], { type: "region" });

export function searchCities(query: string, cities: readonly City[], limit = 8): City[] {
  const [name, country = ""] = normalize(query)
    .split(",")
    .map((part) => part.trim());
  if (!name || limit <= 0) return [];
  return cities
    .flatMap((city) => {
      const ranked = city as Partial<RankedCity>;
      const cc = city.cc.toUpperCase();
      if (
        country &&
        normalize(cc) !== country &&
        normalize(countries.of(cc) ?? "") !== country &&
        !(cc === "GB" && ["uk", "great britain"].includes(country))
      )
        return [];
      const names = [normalize(city.name), normalize(ranked.ascii ?? city.name)];
      const priority = names.some((n) => n.startsWith(name))
        ? 0
        : names.some((n) => n.split(/[\s-]+/).some((word) => word.startsWith(name)))
          ? 1
          : -1;
      return priority < 0 ? [] : [{ city, priority, population: ranked.population ?? 0 }];
    })
    .sort((a, b) => a.priority - b.priority || b.population - a.population || a.city.id - b.city.id)
    .slice(0, limit)
    .map(({ city }) => city);
}
