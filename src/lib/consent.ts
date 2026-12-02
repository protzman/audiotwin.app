export type Consent = { analytics: boolean; ads: boolean; at: string };

const KEY = "audiotwin-consent-v1";
const CHANGE = "audiotwin:consent-change";
const SETTINGS = "audiotwin:consent-settings";
let memory: Consent | null = null;

export function getConsent(): Consent | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (
      value &&
      typeof value === "object" &&
      "analytics" in value &&
      typeof value.analytics === "boolean" &&
      "ads" in value &&
      typeof value.ads === "boolean" &&
      "at" in value &&
      typeof value.at === "string" &&
      Number.isFinite(Date.parse(value.at))
    )
      return { analytics: value.analytics, ads: value.ads, at: value.at };
    return null;
  } catch {
    return memory;
  }
}

export function applyConsent(c: Pick<Consent, "analytics" | "ads">): void {
  if (typeof window === "undefined") return;
  const target = window as Window & {
    gtag?: (command: "consent", action: "update", values: Record<string, string>) => void;
  };
  target.gtag?.("consent", "update", {
    analytics_storage: c.analytics ? "granted" : "denied",
    ad_storage: c.ads ? "granted" : "denied",
    ad_user_data: c.ads ? "granted" : "denied",
    ad_personalization: c.ads ? "granted" : "denied",
  });
}

export function setConsent(c: Pick<Consent, "analytics" | "ads">): void {
  const choice: Consent = { analytics: c.analytics, ads: c.ads, at: new Date().toISOString() };
  memory = choice;
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {
    /* Keep this session's choice. */
  }
  applyConsent(choice);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGE));
}

export function onConsentChange(cb: (c: Consent | null) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = () => {
    const choice = getConsent();
    applyConsent(choice ?? { analytics: false, ads: false });
    cb(choice);
  };
  const storage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener(CHANGE, listener);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(CHANGE, listener);
    window.removeEventListener("storage", storage);
  };
}

export function openConsentSettings(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SETTINGS));
}
