import { describe, it, expect } from "vite-plus/test";
import {
  applyConsent,
  getConsent,
  onConsentChange,
  openConsentSettings,
  setConsent,
} from "./consent";

describe("consent", () => {
  it("validates stored choices, persists preferences, and maps all four consent signals", () => {
    const oldStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    const values = new Map<string, string>();
    const updates: unknown[][] = [];
    const events = new EventTarget();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: Object.assign(events, {
        gtag: (...args: unknown[]) => updates.push(args),
      }),
    });
    try {
      expect(getConsent()).toBeNull();
      for (const invalid of [
        "{",
        "null",
        "{}",
        '{"analytics":"yes","ads":true,"at":"2026-12-02"}',
        '{"analytics":true,"ads":false,"at":"invalid"}',
      ]) {
        values.set("audiotwin-consent-v1", invalid);
        expect(getConsent()).toBeNull();
      }
      let changes = 0;
      const unsubscribe = onConsentChange(() => {
        changes++;
      });
      setConsent({ analytics: true, ads: false });
      expect(getConsent()).toMatchObject({ analytics: true, ads: false });
      expect(new Date(getConsent()!.at).toISOString()).toBe(getConsent()!.at);
      expect(changes).toBe(1);
      expect(updates.at(-1)).toEqual([
        "consent",
        "update",
        {
          analytics_storage: "granted",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        },
      ]);
      unsubscribe();
      setConsent({ analytics: false, ads: true });
      expect(changes).toBe(1);
      expect(updates.at(-1)).toEqual([
        "consent",
        "update",
        {
          analytics_storage: "denied",
          ad_storage: "granted",
          ad_user_data: "granted",
          ad_personalization: "granted",
        },
      ]);
      let reopened = false;
      events.addEventListener("audiotwin:consent-settings", () => {
        reopened = true;
      });
      openConsentSettings();
      expect(reopened).toBe(true);
      Reflect.deleteProperty(window, "gtag");
      expect(() => applyConsent({ analytics: false, ads: false })).not.toThrow();
    } finally {
      if (oldStorage) Object.defineProperty(globalThis, "localStorage", oldStorage);
      else Reflect.deleteProperty(globalThis, "localStorage");
      if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow);
      else Reflect.deleteProperty(globalThis, "window");
    }
  });
});
