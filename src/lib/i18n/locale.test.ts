import { describe, expect, it } from "vite-plus/test";
import { pickLocale } from "./locale";

describe("pickLocale", () => {
  it("follows the browser's first language we have", () => {
    expect(pickLocale(null, ["es-MX", "en-US"])).toBe("es");
    expect(pickLocale(null, ["de-AT"])).toBe("de");
    expect(pickLocale(null, ["fr-FR", "de-DE", "en"])).toBe("de");
  });
  it("falls back to English", () => {
    expect(pickLocale(null, ["fr-FR", "ja"])).toBe("en");
    expect(pickLocale(null, [])).toBe("en");
  });
  it("prefers a choice made in the picker", () => {
    expect(pickLocale("en", ["es-ES"])).toBe("en");
    expect(pickLocale("de", ["en-US"])).toBe("de");
  });
  it("ignores a saved value that isn't a language we have", () => {
    expect(pickLocale("fr", ["es"])).toBe("es");
  });
});
