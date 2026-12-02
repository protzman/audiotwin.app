/// <reference types="node" />
// Builds public/cities/ from GeoNames dumps in scripts/data/:
//   cities1000.txt        https://download.geonames.org/export/dump/cities1000.zip
//   admin1CodesASCII.txt  https://download.geonames.org/export/dump/admin1CodesASCII.txt
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { buildChunks, parseGeoNames } from "../src/lib/cities.ts";

const data = new URL("./data/", import.meta.url);
const out = new URL("../public/cities/", import.meta.url);

const cities = parseGeoNames(
  await readFile(new URL(process.argv[2] ?? "cities1000.txt", data), "utf8"),
  await readFile(new URL("admin1CodesASCII.txt", data), "utf8").catch(() => ""),
);
if (!cities.length) throw new Error("No valid GeoNames cities found");

const { split, chunks } = buildChunks(cities);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await writeFile(new URL("manifest.json", out), JSON.stringify({ split }));
let bytes = 0;
let largest = 0;
for (const [prefix, entries] of chunks) {
  const json = JSON.stringify(entries);
  bytes += json.length;
  largest = Math.max(largest, json.length);
  await writeFile(new URL(`${prefix}.json`, out), json);
}
console.log(
  `${cities.length} cities → ${chunks.size} chunks (${split.length} split), ` +
    `avg ${Math.round(bytes / chunks.size / 1024)} KB, largest ${Math.round(largest / 1024)} KB`,
);
