import { describe, expect, test } from "vite-plus/test";
import { artistKey } from "../match/pairKey";
import { tasteKey } from "./key";

describe("tasteKey", () => {
  test("matches artistKey for Latin names", () => {
    for (const name of ["Beyoncé", "Sigur Rós", "The Weeknd", "Simon & Garfunkel", "Spacey Jane"])
      expect(tasteKey(name)).toBe(artistKey(name));
    expect(tasteKey("BEYONCE")).toBe(tasteKey("Beyoncé"));
    expect(tasteKey("Simon and Garfunkel")).toBe(tasteKey("Simon & Garfunkel"));
  });

  test("keeps marks that tell non-Latin names apart", () => {
    expect(tasteKey("अरिजीत सिंह")).not.toBe(tasteKey("अरजत सह"));
    expect(tasteKey("バンド")).not.toBe(tasteKey("ハント"));
    expect(tasteKey("ガ")).toBe("ガ");
    expect(tasteKey("华晨宇")).toBe("华晨宇");
  });

  test("symbol-only names get a stable, path-safe key", () => {
    expect(tasteKey("!!!")).toBe("~21-21-21");
    expect(tasteKey(" !!! ")).toBe(tasteKey("!!!"));
    expect(tasteKey("†‡†")).not.toBe(tasteKey("▲"));
    expect(tasteKey("a/b")).not.toContain("/");
    expect(tasteKey("   ")).toBe("");
  });
});
