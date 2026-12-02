// After `vp build`: put the signed-out landing page's HTML into dist/index.html so the headline
// paints before any JavaScript runs. Every other route is served dist/app.html (the empty shell;
// see the rewrite in firebase.json), so /me, /submit etc. never flash landing content.
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const { render } = await import(path.join(root, "node_modules/.prerender/entry.js"));

const shellPath = path.join(dist, "index.html");
const shell = readFileSync(shellPath, "utf8");
if (!shell.includes('<div id="root"></div>'))
  throw new Error("prerender: #root not found or not empty");
copyFileSync(shellPath, path.join(dist, "app.html"));

// Preload the headline font so the largest text doesn't repaint late.
const font = readdirSync(path.join(dist, "assets")).find((f) =>
  /^nunito-latin-wght-normal-.*\.woff2$/.test(f),
);
const preload = font
  ? `<link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin />\n  `
  : "";

// Inline the stylesheet so the first paint needs nothing but this HTML file.
const cssTag = shell.match(/<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/);
if (!cssTag) throw new Error("prerender: stylesheet link not found");
const css = readFileSync(path.join(dist, cssTag[1]), "utf8");

const html = shell
  .replace(cssTag[0], () => `<style>${css}</style>`)
  .replace("</head>", `  ${preload}</head>`)
  .replace('<div id="root"></div>', `<div id="root">${await render()}</div>`);
writeFileSync(shellPath, html);
console.log(
  `prerender: landing ${Math.round(html.length / 1024)} KB, font preload ${font ? "on" : "off"}`,
);
