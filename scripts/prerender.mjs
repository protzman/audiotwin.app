// After `vp build`: put the signed-out landing page's HTML into dist/index.html, and the FAQ's
// into dist/faq.html, so they paint (and can be read by crawlers) before any JavaScript runs.
// Every other route is served dist/app.html (the empty shell; see the rewrite in
// firebase.json), so /me, /submit etc. never flash landing content.
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const { render, PAGES } = await import(path.join(root, "node_modules/.prerender/entry.js"));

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

const site = "https://audiotwin.app";
const ld = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
const escapeAttr = (v) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const text = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

/** One prerendered page: the shell with this page's head tags and its HTML in #root. */
function page({ body, title, description, path: urlPath, extraHead = "" }) {
  const url = `${site}${urlPath}`;
  const head = [
    `<link rel="canonical" href="${url}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    extraHead,
  ]
    .filter(Boolean)
    .join("\n    ");
  return shell
    .replace(cssTag[0], () => `<style>${css}</style>`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escapeAttr(title)}</title>`)
    .replace(
      /(<meta\s+name="description"\s+content=")[^"]*(")/,
      (_, a, b) => `${a}${escapeAttr(description)}${b}`,
    )
    .replace(/(<meta property="og:url" content=")[^"]*(")/, (_, a, b) => `${a}${url}${b}`)
    .replace(
      /(<meta property="og:title" content=")[^"]*(")/,
      (_, a, b) => `${a}${escapeAttr(title)}${b}`,
    )
    .replace(
      /(<meta\s+property="og:description"\s+content=")[^"]*(")/,
      (_, a, b) => `${a}${escapeAttr(description)}${b}`,
    )
    .replace("</head>", () => `  ${head}\n    ${preload}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}

// "/": the canonical home (not the web.app domain), and what the site is.
const home = page({
  body: await render("/"),
  ...PAGES["/"],
  path: "/",
  extraHead: ld({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: "AudioTwin", alternateName: "Audio Twin", url: `${site}/` },
      {
        "@type": "Organization",
        name: "AudioTwin",
        url: `${site}/`,
        logo: `${site}/icon-512.png`,
      },
      {
        "@type": "WebApplication",
        name: "AudioTwin",
        url: `${site}/`,
        applicationCategory: "SocialNetworkingApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        description: PAGES["/"].description,
      },
    ],
  }),
});
writeFileSync(shellPath, home);

// "/faq": real HTML so crawlers that don't run JavaScript (most AI search bots) can read it,
// plus FAQPage data built from the rendered questions and answers.
const faqBody = await render("/faq");
const qa = [
  ...faqBody.matchAll(
    /<summary[^>]*>([\s\S]*?)<\/summary>[\s\S]*?data-answer[^>]*>([\s\S]*?)<\/div><\/details>/g,
  ),
].map(([, q, a]) => ({ q: text(q.replace(/<span[\s\S]*?<\/span>/g, "")), a: text(a) }));
if (qa.length < 5) throw new Error(`prerender: only ${qa.length} FAQ entries found`);
const faq = page({
  body: faqBody,
  ...PAGES["/faq"],
  path: "/faq",
  extraHead: ld({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qa.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  }),
});
writeFileSync(path.join(dist, "faq.html"), faq);

for (const route of ["/safety"]) {
  writeFileSync(
    path.join(dist, `${route.slice(1)}.html`),
    page({ body: await render(route), ...PAGES[route], path: route }),
  );
}

// "/compare": real HTML for crawlers and AI assistants, like the FAQ.
writeFileSync(
  path.join(dist, "compare.html"),
  page({ body: await render("/compare"), ...PAGES["/compare"], path: "/compare" }),
);

// The sitemap's dates follow each build, so crawlers see the pages have changed.
const sitemapPath = path.join(dist, "sitemap.xml");
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  sitemapPath,
  readFileSync(sitemapPath, "utf8").replace(
    /<lastmod>[^<]*<\/lastmod>/g,
    `<lastmod>${today}</lastmod>`,
  ),
);

console.log(
  `prerender: landing ${Math.round(home.length / 1024)} KB, faq ${Math.round(faq.length / 1024)} KB (${qa.length} Q&As), font preload ${font ? "on" : "off"}`,
);
