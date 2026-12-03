/**
 * The app's text. Components read `t` (e.g. `t.landing.title`), which is English until
 * main.tsx loads the visitor's language before the first render. English ships with the app;
 * Spanish and German are separate chunks, downloaded only by people who use them.
 *
 * `t` is a live binding: read it while rendering, never copy it into a module-level constant.
 * Changing language reloads the page, so nothing needs to re-render when it changes.
 */
import en from "./messages/en";
import { LOCALE_KEY, type Locale } from "./locale";

export type Messages = typeof en;
export { LOCALES, LOCALE_NAMES, detectLocale, type Locale } from "./locale";

export let t: Messages = en;
export let locale: Locale = "en";

const loaders: Record<Exclude<Locale, "en">, () => Promise<{ default: Messages }>> = {
  es: () => import("./messages/es"),
  de: () => import("./messages/de"),
};

/** Load a language's text before rendering. Falls back to English if its chunk can't load. */
export async function loadLocale(next: Locale) {
  if (next !== "en") {
    try {
      t = (await loaders[next]()).default;
    } catch (e) {
      console.error(e);
      next = "en";
    }
  }
  locale = next;
  document.documentElement.lang = next;
}

/** The language picker: remember the choice and reload in it. */
export function setLocale(next: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, next);
  } catch {
    return; // Storage blocked: the reload would just pick the browser's language again.
  }
  location.reload();
}
