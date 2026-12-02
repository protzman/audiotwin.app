// Usage: node scripts/render-icons.mjs /absolute/path/to/@resvg/resvg-js
// Obtain resvg with npm exec --yes --package @resvg/resvg-js-cli outside the repo.
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const { Resvg } = require(process.argv[2] || "@resvg/resvg-js");
const assets = new URL("../public/", import.meta.url);
for (const [source, output, size] of [
  ["favicon.svg", "favicon-32.png", 32],
  ["icon-maskable.svg", "apple-touch-icon.png", 180],
  ["icon-maskable.svg", "icon-192.png", 192],
  ["icon-maskable.svg", "icon-512.png", 512],
]) {
  const svg = await readFile(new URL(source, assets));
  const png = new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();
  await writeFile(new URL(output, assets), png);
  console.log(`${output}: ${size}×${size}`);
}
