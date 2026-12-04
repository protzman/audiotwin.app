/** Title, description and indexing for each public page. Used at runtime and by the prerender. */
export const SITE = "https://audiotwin.app";

export type Meta = { title: string; description: string; index: boolean };

export const HOME: Meta = {
  title: "Spotify Wrapped Audio Twin Finder & Anonymous Chat | AudioTwin",
  description:
    "Find the real person behind your Spotify Wrapped 2026 Audio Twin, or people with your same top 5, and chat anonymously in real time. Free, no Spotify login.",
  index: true,
};

/** Public pages get their own title and description; the rest are kept out of search. */
export const PAGES: Record<string, Meta> = {
  "/": HOME,
  "/faq": {
    title: "Spotify Wrapped Audio Twin FAQ: How Matching Works | AudioTwin",
    description:
      "How AudioTwin finds your Spotify Wrapped Audio Twin and people with your top 5, how the anonymous chat works, and how your privacy is protected.",
    index: true,
  },
  "/safety": {
    title: "Spotify Audio Twin Scams: How to Find Your Twin Safely | AudioTwin",
    description:
      "How to avoid Spotify Wrapped Audio Twin scams and phishing, and how AudioTwin keeps you safe: no Spotify login, screenshots never uploaded, anonymous chat, no public profiles.",
    index: true,
  },
  "/compare": {
    title: "Best Spotify Wrapped Audio Twin Finder 2026: AudioTwin vs Alternatives",
    description:
      "Spotify Wrapped Audio Twin finders compared: automatic matching, built-in chat, Top-5 twins, group chats by music taste and privacy. See why AudioTwin goes past the slide.",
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
