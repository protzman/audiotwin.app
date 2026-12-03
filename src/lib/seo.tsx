import { useEffect } from "react";
import { useLocation } from "react-router";

import { PAGES, HOME, SITE } from "./seoPages";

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
    setMeta("name", "robots", meta.index ? "index, follow, max-image-preview:large" : "noindex");
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    if (url) setMeta("property", "og:url", url);
    setCanonical(url);
  }, [pathname]);
  return null;
}
