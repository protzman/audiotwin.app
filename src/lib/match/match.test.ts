import { describe, expect, it } from "vite-plus/test";
import { normalizeText } from "./normalize";
import {
  ageHashes,
  canonicalPairString,
  canonicalV6String,
  computePairKey,
  computeV6Key,
  isNear,
  nearDist,
} from "./pairKey";
import { cardInputSchema, type City } from "./schema";

const austin: City = { id: 4671654, name: "Austin", cc: "US", lat: 30.27, lng: -97.74 };
const lisbon: City = { id: 2267057, name: "Lisbon", cc: "PT", lat: 38.72, lng: -9.14 };
const tokyo: City = { id: 1850147, name: "Tokyo", cc: "JP", lat: 35.69, lng: 139.69 };
const fallsChurch: City = { id: 4758390, name: "Falls Church", cc: "US", lat: 38.88, lng: -77.17 };
const washington: City = { id: 4140963, name: "Washington", cc: "US", lat: 38.9, lng: -77.04 };
const baltimore: City = { id: 4347778, name: "Baltimore", cc: "US", lat: 39.29, lng: -76.61 };
const richmond: City = { id: 4781708, name: "Richmond", cc: "US", lat: 37.55, lng: -77.46 };
const newYork: City = { id: 5128581, name: "New York City", cc: "US", lat: 40.71, lng: -74.01 };
const ghent: City = { id: 2797656, name: "Gent", cc: "BE", lat: 51.05, lng: 3.72 };
const lille: City = { id: 2998324, name: "Lille", cc: "FR", lat: 50.63, lng: 3.06 };
const brussels: City = { id: 2800866, name: "Brussels", cc: "BE", lat: 50.85, lng: 4.35 };

// Same age/sign on both sides keeps the city-focused tests simple; mirroring is tested separately.
const shared = {
  artistA: "The Weeknd",
  artistB: "Beyoncé",
  listeningDecade: 20,
  topGenre: "R&B",
  selfAge: 30,
  selfStarSign: "leo" as const,
  twinAge: 30,
  twinStarSign: "leo" as const,
};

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
      selfAge: 30,
      selfStarSign: "leo",
      twinAge: 30,
      twinStarSign: "leo",
      selfCity: lisbon,
      twinCity: austin,
    });
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("ignores the exact cities (proximity is checked separately) but not the countries", async () => {
    const base = await computePairKey({ ...shared, selfCity: fallsChurch, twinCity: ghent });
    expect(await computePairKey({ ...shared, selfCity: washington, twinCity: brussels })).toBe(
      base,
    );
    expect(await computePairKey({ ...shared, selfCity: ghent, twinCity: fallsChurch })).toBe(base);
    expect(await computePairKey({ ...shared, selfCity: fallsChurch, twinCity: lille })).not.toBe(
      base,
    );
  });

  it("differs when any shared field differs", async () => {
    const base = await computePairKey({ ...shared, selfCity: austin, twinCity: lisbon });
    const variants = [
      { ...shared, artistA: "Drake" },
      { ...shared, listeningDecade: 30 },
    ];
    for (const v of variants)
      expect(await computePairKey({ ...v, selfCity: austin, twinCity: lisbon })).not.toBe(base);
    expect(await computePairKey({ ...shared, selfCity: austin, twinCity: tokyo })).not.toBe(base);
  });

  it("ignores which artist is listed first (each twin's slide may flip them)", async () => {
    const a = await computePairKey({ ...shared, selfCity: austin, twinCity: lisbon });
    const b = await computePairKey({
      ...shared,
      artistA: shared.artistB,
      artistB: shared.artistA,
      selfCity: lisbon,
      twinCity: austin,
    });
    expect(b).toBe(a);
  });

  it("ignores the genre (v5): translated or missing genres can't block a match", async () => {
    const base = await computePairKey({ ...shared, selfCity: austin, twinCity: lisbon });
    for (const topGenre of ["pop", "", "Hiphop", undefined])
      expect(
        await computePairKey({ ...shared, topGenre, selfCity: austin, twinCity: lisbon }),
      ).toBe(base);
  });

  it("has a stable canonical form", () => {
    expect(canonicalPairString({ ...shared, selfCity: lisbon, twinCity: austin })).toBe(
      "audiotwin-v5|beyonce|weeknd|20|30|leo|PT|30|leo|US",
    );
  });
});

describe("v6 pair key", () => {
  it("is identical for mirrored twins with swapped artists and case or accents changed", async () => {
    const a = await computeV6Key({
      ...shared,
      artistA: "Beyoncé",
      artistB: "The Weeknd",
      selfStarSign: "leo",
      twinStarSign: "scorpio",
      selfCity: austin,
      twinCity: lisbon,
    });
    const b = await computeV6Key({
      ...shared,
      artistA: "the WEEKND",
      artistB: "BEYONCE",
      selfStarSign: "scorpio",
      twinStarSign: "leo",
      selfAge: 31,
      twinAge: 29,
      selfCity: lisbon,
      twinCity: austin,
    });
    expect(a).toBe(b);
    expect(
      canonicalV6String({
        ...shared,
        artistA: "Beyoncé",
        artistB: "The Weeknd",
        selfStarSign: "leo",
        twinStarSign: "scorpio",
        selfCity: austin,
        twinCity: lisbon,
      }),
    ).toBe("audiotwin-v6.1|beyonce|weeknd|20|leo|scorpio");
  });

  it("ignores spaces inside artist names (v6.1)", async () => {
    const base = { ...shared, selfCity: austin, twinCity: lisbon };
    const a = await computeV6Key({ ...base, artistA: "Tate McRae", artistB: "NewJeans" });
    const b = await computeV6Key({ ...base, artistA: "tate mc rae", artistB: "New Jeans" });
    expect(a).toBe(b);
    // Typos still don't match: the key stays exact.
    expect(await computeV6Key({ ...base, artistA: "Tate McRay", artistB: "NewJeans" })).not.toBe(a);
  });

  it("keeps the pre-6.1 v6 string (spaces kept) for joining older cards", () => {
    expect(
      canonicalV6String(
        {
          ...shared,
          artistA: "Tate McRae",
          artistB: "New Jeans",
          selfCity: austin,
          twinCity: lisbon,
        },
        "v6",
      ),
    ).toBe("audiotwin-v6|new jeans|tate mcrae|20|leo|leo");
  });

  it("changes when either star sign changes", async () => {
    const base = await computeV6Key({ ...shared, selfCity: austin, twinCity: lisbon });
    expect(
      await computeV6Key({ ...shared, twinStarSign: "aries", selfCity: austin, twinCity: lisbon }),
    ).not.toBe(base);
  });

  it("hashes ages with a symmetric one year tolerance", async () => {
    const key = await computeV6Key({ ...shared, selfCity: austin, twinCity: lisbon });
    const { selfAgeH, twinAgeHs } = await ageHashes(key, 30, 31);
    expect(twinAgeHs).toContain(selfAgeH);
    expect((await ageHashes(key, 30, 32)).twinAgeHs).not.toContain(selfAgeH);
  });
});

describe("isNear (keep in sync with near() in firestore.rules)", () => {
  it("treats a suburb and its big city as the same place", () => {
    expect(isNear(fallsChurch, washington)).toBe(true);
    expect(isNear(washington, fallsChurch)).toBe(true);
    expect(isNear(fallsChurch, baltimore)).toBe(true); // ~75 km
    expect(isNear(ghent, brussels)).toBe(true); // ~50 km
  });
  it("rejects far-away cities and other countries", () => {
    expect(isNear(fallsChurch, newYork)).toBe(false); // ~330 km
    expect(isNear(washington, richmond)).toBe(false); // ~150 km
    expect(isNear(ghent, lille)).toBe(false); // close, but another country
    expect(isNear(austin, lisbon)).toBe(false);
  });
});

describe("nearDist (v6 cross-border proximity)", () => {
  it("allows nearby cities across a border", () => {
    expect(nearDist(ghent, lille)).toBe(true);
    expect(isNear(ghent, lille)).toBe(false);
  });
  it("rejects cities roughly 200 km apart", () => {
    expect(nearDist(ghent, { ...lille, lat: 52.85, lng: 2.35 })).toBe(false);
  });
});

describe("mirrored age + star sign", () => {
  // Me: 29, Scorpio, Falls Church. My slide: twin is 34, Capricorn, Ghent.
  const me = {
    ...shared,
    selfAge: 29,
    selfStarSign: "scorpio" as const,
    selfCity: fallsChurch,
    twinAge: 34,
    twinStarSign: "capricorn" as const,
    twinCity: ghent,
  };
  const mirror = {
    ...shared,
    selfAge: 34,
    selfStarSign: "capricorn" as const,
    selfCity: ghent,
    twinAge: 29,
    twinStarSign: "scorpio" as const,
    twinCity: washington,
  };
  it("gives both twins the same key", async () => {
    expect(await computePairKey(mirror)).toBe(await computePairKey(me));
  });
  it("differs when the twin's slide shows a different age or sign for me", async () => {
    const base = await computePairKey(me);
    expect(await computePairKey({ ...mirror, twinAge: 30 })).not.toBe(base);
    expect(await computePairKey({ ...mirror, twinStarSign: "libra" as const })).not.toBe(base);
  });
  it("differs when someone copies my slide instead of mirroring it", async () => {
    expect(await computePairKey({ ...me, selfCity: ghent, twinCity: fallsChurch })).not.toBe(
      await computePairKey(me),
    );
  });
});

describe("cardInputSchema", () => {
  const valid = { ...shared, selfCity: austin, twinCity: lisbon };
  it("accepts a valid card", () => expect(cardInputSchema.safeParse(valid).success).toBe(true));
  it("rejects a non-decade age", () =>
    expect(cardInputSchema.safeParse({ ...valid, listeningDecade: 25 }).success).toBe(false));
  it("accepts a missing or empty genre", () => {
    const { topGenre: _, ...noGenre } = valid;
    expect(cardInputSchema.safeParse(noGenre).success).toBe(true);
    expect(cardInputSchema.safeParse({ ...valid, topGenre: "  " }).success).toBe(true);
  });
  it("rejects empty artists", () =>
    expect(cardInputSchema.safeParse({ ...valid, artistA: "   " }).success).toBe(false));
  it("rejects a bad city", () =>
    expect(
      cardInputSchema.safeParse({ ...valid, selfCity: { ...austin, cc: "USA" } }).success,
    ).toBe(false));
  it("enforces 13+ in the US and 16+ in the EU", () => {
    expect(cardInputSchema.safeParse({ ...valid, selfAge: 13 }).success).toBe(true);
    expect(cardInputSchema.safeParse({ ...valid, selfAge: 12 }).success).toBe(false);
    expect(cardInputSchema.safeParse({ ...valid, selfAge: 15, selfCity: ghent }).success).toBe(
      false,
    );
    expect(cardInputSchema.safeParse({ ...valid, selfAge: 16, selfCity: ghent }).success).toBe(
      true,
    );
  });
});
