/** Title, description and indexing for each public page. Used at runtime and by the prerender. */
export const SITE = "https://audiotwin.app";

export type Meta = { title: string; description: string; index: boolean };

export const HOME: Meta = {
  title: "Find Your Spotify Wrapped Audio Twin | AudioTwin",
  description:
    "Connect with your Spotify Wrapped 2026 Audio Twin. Add your Audio Twin slide, get matched with the real person, and chat. Free and private, no Spotify login.",
  index: true,
};

/** Public pages get their own title and description; the rest are kept out of search. */
export const PAGES: Record<string, Meta> = {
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
