/** The languages the app is translated into. English is the source and the fallback. */
export const LOCALES = ["en", "es", "de"] as const;
export type Locale = (typeof LOCALES)[number];

/** A choice made in the language picker; without one, the browser's languages decide. */
export const LOCALE_KEY = "audiotwin-locale";

/** Each language in its own language, for the picker. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Español",
  de: "Deutsch",
};

const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);

/**
 * The saved choice if there is one, otherwise the first of the browser's languages we have
 * ("es-MX" → es, "de-AT" → de), otherwise English.
 * index.html has an inline copy of this (it hides the English prerender while JS loads): keep both in step.
 */
export function pickLocale(saved: string | null, preferred: readonly string[]): Locale {
  if (isLocale(saved)) return saved;
  for (const tag of preferred) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return "en";
}

export function detectLocale(): Locale {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LOCALE_KEY);
  } catch {
    // Storage blocked (private mode, embedded browsers): fall back to the browser's languages.
  }
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
  return pickLocale(saved, preferred);
}
