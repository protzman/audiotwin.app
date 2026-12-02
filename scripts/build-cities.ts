/// <reference types="node" />
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseCitiesTsv } from "../src/lib/cities.ts";

const input = process.argv[2] ?? fileURLToPath(new URL("./data/cities15000.txt", import.meta.url));
const cities = parseCitiesTsv(await readFile(input, "utf8"));
if (!cities.length) throw new Error("No valid GeoNames cities found");
await writeFile(new URL("../public/cities.json", import.meta.url), JSON.stringify(cities));
console.log(`Wrote ${cities.length} cities`);
