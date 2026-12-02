import { describe, expect, it } from "vite-plus/test";
import { normalizeText } from "./normalize";
import { canonicalPairString, computePairKey } from "./pairKey";
import { cardInputSchema, type City } from "./schema";

const austin: City = { id: 4671654, name: "Austin", cc: "US", lat: 30.27, lng: -97.74 };
const lisbon: City = { id: 2267057, name: "Lisbon", cc: "PT", lat: 38.72, lng: -9.14 };
const tokyo: City = { id: 1850147, name: "Tokyo", cc: "JP", lat: 35.69, lng: 139.69 };

const shared = { artistA: "The Weeknd", artistB: "Beyoncé", listeningDecade: 20, topGenre: "R&B" };

describe("normalizeText", () => {
  it.each([
    ["The Weeknd", "weeknd"],
    ["  the   WEEKND ", "weeknd"],
    ["Beyoncé", "beyonce"],
    ["R&B", "r and b"],
    ["R and B", "r and b"],
    ["Tyler, The Creator", "tyler the creator"],
    ["AC/DC", "ac dc"],
    ["Sigur Rós", "sigur ros"],
    ["BLACKPINK", "blackpink"],
    ["米津玄師", "米津玄師"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeText(input)).toBe(expected);
  });
});

describe("pair key", () => {
  it("is identical for mirrored twins (A: self X/twin Y, B: self Y/twin X)", async () => {
    const a = await computePairKey({ ...shared, selfCity: austin, twinCity: lisbon });
    const b = await computePairKey({
      artistA: "the weeknd",
      artistB: "BEYONCE",
      listeningDecade: 20,
      topGenre: "r & b",
      selfCity: lisbon,
      twinCity: austin,
    });
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("differs when any shared field or city differs", async () => {
    const base = await computePairKey({ ...shared, selfCity: austin, twinCity: lisbon });
    const variants = [
      { ...shared, artistA: "Drake", selfCity: austin, twinCity: lisbon },
      {
        ...shared,
        artistA: shared.artistB,
        artistB: shared.artistA,
        selfCity: austin,
        twinCity: lisbon,
      },
      { ...shared, listeningDecade: 30, selfCity: austin, twinCity: lisbon },
      { ...shared, topGenre: "pop", selfCity: austin, twinCity: lisbon },
      { ...shared, selfCity: austin, twinCity: tokyo },
    ];
    for (const v of variants) expect(await computePairKey(v)).not.toBe(base);
  });

  it("has a stable canonical form", () => {
    expect(canonicalPairString({ ...shared, selfCity: lisbon, twinCity: austin })).toBe(
      "audiotwin-v1|weeknd|beyonce|20|r and b|2267057|4671654",
    );
  });
});

describe("cardInputSchema", () => {
  const valid = { ...shared, selfCity: austin, twinCity: lisbon };
  it("accepts a valid card", () => expect(cardInputSchema.safeParse(valid).success).toBe(true));
  it("rejects a non-decade age", () =>
    expect(cardInputSchema.safeParse({ ...valid, listeningDecade: 25 }).success).toBe(false));
  it("rejects empty artists", () =>
    expect(cardInputSchema.safeParse({ ...valid, artistA: "   " }).success).toBe(false));
  it("rejects a bad city", () =>
    expect(
      cardInputSchema.safeParse({ ...valid, selfCity: { ...austin, cc: "USA" } }).success,
    ).toBe(false));
});
