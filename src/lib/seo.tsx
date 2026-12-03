import { useEffect } from "react";
import { useLocation } from "react-router";

export const SITE = "https://audiotwin.app";

type Meta = { title: string; description: string; index: boolean };

const HOME: Meta = {
  title: "Find Your Spotify Wrapped Audio Twin | AudioTwin",
  description:
    "Who is your Spotify Wrapped 2026 Audio Twin? Add your Audio Twin slide, get matched with the real person, and chat. Free, private, no Spotify login.",
  index: true,
};

/** Public pages get their own title and description; the rest are kept out of search. */
const PAGES: Record<string, Meta> = {
  "/": HOME,
  "/faq": {
    title: "Spotify Wrapped Audio Twin FAQ: How Matching Works | AudioTwin",
    description:
      "How AudioTwin finds your Spotify Wrapped Audio Twin: what goes into a match, why we ask for age and star sign, and how your privacy is protected.",
    index: true,
  },
  "/privacy": {
    title: "Privacy Policy | AudioTwin",
    description: "What AudioTwin stores, what it never stores, and how to delete your data.",
    index: true,
  },
  "/terms": {
    title: "Terms of Use | AudioTwin",
    description: "The terms for using AudioTwin to find your Spotify Wrapped Audio Twin.",
    index: true,
  },
};

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.append(el);
  }
  el.content = content;
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) return el?.remove();
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.append(el);
  }
  el.href = href;
}

/** Keeps <title>, description, canonical URL and robots in step with the current route. */
export function RouteSeo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
    const page = PAGES[path];
    const meta = page ?? { ...HOME, index: false };
    const url = page ? `${SITE}${path === "/" ? "/" : path}` : null;
    document.title = meta.title;
    setMeta("name", "description", meta.description);
    setMeta("name", "robots", meta.index ? "index, follow" : "noindex");
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    if (url) setMeta("property", "og:url", url);
    setCanonical(url);
  }, [pathname]);
  return null;
}

/** FAQPage structured data, so Google can show the questions directly in results. */
export function FaqJsonLd({ items }: { items: { q: string; a: string }[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
