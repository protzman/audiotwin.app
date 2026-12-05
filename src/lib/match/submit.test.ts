import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { City } from "./schema";

// In-memory stand-in for Firestore that applies the same decisions as firestore.rules:
// one card per user, creates only into empty pair rows, joins only into waiting pairs whose
// creator is my mirror (cities near each other). Batches are atomic.
const store = new Map<string, Record<string, unknown>>();
let beforeCreate: (() => Promise<void>) | undefined;
let commitRound = 0;
let scheduledRound = false;
const rounds = new Set<number>();

vi.mock("firebase/firestore", async () => {
  const { isNear, nearDist } = await import("./pairKey");
  class FirestoreError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }
  const deny = () => {
    throw new FirestoreError("permission-denied");
  };
  return {
    FirestoreError,
    serverTimestamp: () => "TS",
    doc: (_db: unknown, ...path: string[]) => ({ path: path.join("/") }),
    getDoc: async (ref: { path: string }) => ({
      exists: () => store.has(ref.path),
      data: () => store.get(ref.path),
    }),
    writeBatch: () => {
      const writes: Array<{ path: string; data: Record<string, unknown>; op: "set" | "update" }> =
        [];
      return {
        set: (ref: { path: string }, data: Record<string, unknown>) =>
          writes.push({ path: ref.path, data, op: "set" }),
        update: (ref: { path: string }, data: Record<string, unknown>) =>
          writes.push({ path: ref.path, data, op: "update" }),
        async commit() {
          const round = commitRound;
          rounds.add(round);
          if (!scheduledRound) {
            scheduledRound = true;
            queueMicrotask(() => {
              commitRound++;
              scheduledRound = false;
            });
          }
          await Promise.resolve();
          if (writes.some((w) => w.op === "set" && w.path.startsWith("pairs/")) && beforeCreate) {
            const hook = beforeCreate;
            beforeCreate = undefined;
            await hook();
          }
          const next = new Map(store);
          for (const w of writes) {
            const cur = next.get(w.path);
            if (w.path.startsWith("users/")) {
              if (cur) deny(); // one card per account
            } else if (w.op === "set") {
              if (cur) deny(); // slot taken
            } else {
              if (!cur) throw new FirestoreError("not-found");
              const card = writes.find((x) => x.path.startsWith("users/"))!.data;
              if (cur.memberB !== null || cur.status !== "waiting") deny();
              if (cur.v === 6) {
                if (card.v !== 6) deny();
                const { selfAgeH, twinAgeHs } = card as { selfAgeH: string; twinAgeHs: string[] };
                const { aSelfAgeH, aTwinAgeHs } = cur as {
                  aSelfAgeH: string;
                  aTwinAgeHs: string[];
                };
                if (!aTwinAgeHs.includes(selfAgeH) || !twinAgeHs.includes(aSelfAgeH)) deny();
                if (!nearDist(card.selfGeo as City, cur.aTwinGeo as City)) deny();
                if (!nearDist(card.twinGeo as City, cur.aSelfGeo as City)) deny();
              } else {
                if (card.v === 6) {
                  // Legacy joins retain today's exact city and age behavior.
                  if (!isNear(card.selfGeo as City, cur.aTwinGeo as City)) deny();
                  if (!isNear(card.twinGeo as City, cur.aSelfGeo as City)) deny();
                  if (card.selfGeo === undefined) deny();
                } else {
                  if (!isNear(card.selfGeo as City, cur.aTwinGeo as City)) deny();
                  if (!isNear(card.twinGeo as City, cur.aSelfGeo as City)) deny();
                }
              }
            }
            next.set(w.path, w.op === "update" ? { ...cur, ...w.data } : w.data);
          }
          store.clear();
          next.forEach((v, k) => store.set(k, v));
        },
      };
    },
  };
});

const { submitCard } = await import("./submit");
const { matchesOldPair } = await import("./server");
type OldPair = import("./server").OldPair;
type TwinProfile = import("./server").TwinProfile;

const fallsChurch: City = { id: 4758390, name: "Falls Church", cc: "US", lat: 38.88, lng: -77.17 };
const washington: City = { id: 4140963, name: "Washington", cc: "US", lat: 38.9, lng: -77.04 };
const seattle: City = { id: 5809844, name: "Seattle", cc: "US", lat: 47.61, lng: -122.33 };
const ghent: City = { id: 2797656, name: "Gent", cc: "BE", lat: 51.05, lng: 3.72 };
const antwerp: City = { id: 2803138, name: "Antwerpen", cc: "BE", lat: 51.22, lng: 4.4 };
const liege: City = { id: 2792413, name: "Liège", cc: "BE", lat: 50.63, lng: 5.57 };
const lille: City = { id: 2998324, name: "Lille", cc: "FR", lat: 50.63, lng: 3.06 };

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
// Me in Falls Church; my slide says my twin is in Ghent.
const me = { ...shared, selfCity: fallsChurch, twinCity: ghent };
// My twin lives in Ghent; their slide labelled me "Washington".
const twin = { ...shared, selfCity: ghent, twinCity: washington };
const db = {} as never;

describe("submitCard", () => {
  beforeEach(() => {
    store.clear();
    beforeCreate = undefined;
    commitRound = 0;
    scheduledRound = false;
    rounds.clear();
  });

  it("first person creates the pair row and waits as A", async () => {
    const r = await submitCard(db, "me", me);
    expect(r).toMatchObject({ role: "A" });
    expect(r.pairKey).toMatch(/^[0-9a-f]{64}-0$/);
    expect(store.get(`pairs/${r.pairKey}`)).toMatchObject({ memberA: "me", status: "waiting" });
  });

  it("matches even when Spotify labelled me by the nearby big city", async () => {
    const a = await submitCard(db, "me", me);
    const b = await submitCard(db, "twin", twin);
    expect(b).toMatchObject({ role: "B", pairKey: a.pairKey });
    expect(store.get(`pairs/${a.pairKey}`)).toMatchObject({ memberB: "twin", status: "active" });
  });

  it("matches when the twin's slide lists the artists the other way round", async () => {
    const a = await submitCard(db, "me", me);
    const b = await submitCard(db, "twin", { ...twin, artistA: me.artistB, artistB: me.artistA });
    expect(b).toMatchObject({ role: "B", pairKey: a.pairKey });
  });

  it("matches twins who typed different genres, or none (genre isn't in the v5 key)", async () => {
    const a = await submitCard(db, "me", { ...me, topGenre: "Hiphop" });
    const b = await submitCard(db, "twin", { ...twin, topGenre: "" });
    expect(b).toMatchObject({ role: "B", pairKey: a.pairKey });
  });

  it("matches v6 twins whose age differs by one year", async () => {
    await submitCard(db, "me", me);
    expect(await submitCard(db, "t1", { ...twin, selfAge: twin.selfAge + 1 })).toMatchObject({
      role: "B",
    });
  });

  it("does not match ages that differ by two", async () => {
    await submitCard(db, "me", me);
    expect((await submitCard(db, "t1", { ...twin, selfAge: twin.selfAge + 2 })).role).toBe("A");
  });

  it("matches nearby twins across a country border", async () => {
    await submitCard(db, "me", me);
    const borderTwin = { ...twin, selfCity: lille };
    expect((await submitCard(db, "t1", borderTwin)).role).toBe("B");
  });

  it("creates the pair row under the v6 key", async () => {
    const { computeV6Key } = await import("./pairKey");
    const r = await submitCard(db, "me", me);
    expect(r.pairKey).toBe(`${await computeV6Key(me)}-0`);
  });

  it("works in either order", async () => {
    const b = await submitCard(db, "twin", twin);
    const a = await submitCard(db, "me", me);
    expect(b.role).toBe("A");
    expect(a).toMatchObject({ role: "B", pairKey: b.pairKey });
  });

  it("an occupied non-matching slot 0 falls back to slot 1", async () => {
    await submitCard(db, "me", me);
    // Same key, but outside the proximity bounds of the waiting card.
    const other = await submitCard(db, "s", { ...shared, selfCity: seattle, twinCity: antwerp });
    expect(other).toMatchObject({ role: "A" });
    expect(other.pairKey.endsWith("-1")).toBe(true);
    // My real twin still finds my card.
    const myTwin = await submitCard(db, "twin", twin);
    expect(myTwin.role).toBe("B");
    expect(myTwin.pairKey.endsWith("-0")).toBe(true);
  });

  it("does not match cities that are too far apart", async () => {
    const mine = await submitCard(db, "me", me);
    const far = await submitCard(db, "x", { ...shared, selfCity: liege, twinCity: seattle });
    expect(far).toMatchObject({ role: "A" });
    expect(far.pairKey.endsWith("-1")).toBe(true);
    expect(store.get(`pairs/${mine.pairKey}`)).toMatchObject({ memberA: "me", memberB: null });
  });

  it("a third look-alike after slot 0 is full uses slot 1", async () => {
    const a = await submitCard(db, "me", me);
    await submitCard(db, "twin", twin);
    const c = await submitCard(db, "copycat", twin);
    expect(c).toMatchObject({ role: "A" });
    expect(c.pairKey.endsWith("-1")).toBe(true);
    expect(store.get(`pairs/${a.pairKey}`)).toMatchObject({ memberA: "me", memberB: "twin" });
    expect(store.get("users/copycat")).toMatchObject({ role: "A" });
  });

  it("writes the conflict card on slot 0 when all five slots are occupied", async () => {
    const { ageHashes, computeV6Key } = await import("./pairKey");
    const key = await computeV6Key(me);
    const hashes = await ageHashes(key, 40, 50);
    for (let slot = 0; slot < 5; slot++) {
      store.set(`pairs/${key}-${slot}`, {
        v: 6,
        aSelfAgeH: hashes.selfAgeH,
        aTwinAgeHs: hashes.twinAgeHs,
        memberA: `other-${slot}`,
        memberB: null,
        aSelfGeo: seattle,
        aTwinGeo: antwerp,
        status: "waiting",
      });
    }
    const result = await submitCard(db, "me", me);
    expect(result).toMatchObject({ role: "conflict", pairKey: `${key}-0` });
    expect(store.get("users/me")).toMatchObject({ role: "conflict", pairKey: `${key}-0` });
  });

  it("refuses a second card and leaves the first one alone", async () => {
    const first = await submitCard(db, "me", me);
    await expect(submitCard(db, "me", { ...me, selfAge: 31 })).rejects.toThrow();
    expect(store.get("users/me")).toMatchObject({ role: "A", pairKey: first.pairKey });
  });

  it("joins when the twin creates slot 0 between the join and create rounds", async () => {
    const { computeV6Key, ageHashes } = await import("./pairKey");
    beforeCreate = async () => {
      const key = await computeV6Key(me);
      const ageH = await ageHashes(key, twin.selfAge, twin.twinAge);
      store.set(`pairs/${key}-0`, {
        v: 6,
        aSelfAgeH: ageH.selfAgeH,
        aTwinAgeHs: ageH.twinAgeHs,
        memberA: "twin",
        memberB: null,
        aSelfGeo: twin.selfCity,
        aTwinGeo: twin.twinCity,
        status: "waiting",
      });
      store.set("users/twin", {
        v: 6,
        selfAgeH: ageH.selfAgeH,
        twinAgeHs: ageH.twinAgeHs,
        pairKey: `${key}-0`,
        role: "A",
        selfGeo: twin.selfCity,
        twinGeo: twin.twinCity,
      });
    };
    const b = await submitCard(db, "me", me);
    expect(b).toMatchObject({ role: "B", pairKey: expect.stringMatching(/-0$/) });
  });

  it("joins a legacy v5 waiting pair", async () => {
    const { computePairKey, pairDocId } = await import("./pairKey");
    const id = pairDocId(await computePairKey(me));
    store.set(`pairs/${id}`, {
      memberA: "legacy",
      memberB: null,
      aSelfGeo: twin.selfCity,
      aTwinGeo: twin.twinCity,
      status: "waiting",
    });
    expect(await submitCard(db, "me", me)).toMatchObject({ role: "B", pairKey: id });
    expect("v" in store.get("users/me")!).toBe(false);
  });

  it("joins a pre-6.1 v6 waiting pair on its old key (artist spaces kept)", async () => {
    const { ageHashes, computeV6Key, pairDocId } = await import("./pairKey");
    const v60Key = await computeV6Key(twin, "v6");
    const ageH = await ageHashes(v60Key, twin.selfAge, twin.twinAge);
    const id = pairDocId(v60Key);
    store.set(`pairs/${id}`, {
      v: 6,
      aSelfAgeH: ageH.selfAgeH,
      aTwinAgeHs: ageH.twinAgeHs,
      memberA: "older",
      memberB: null,
      aSelfGeo: twin.selfCity,
      aTwinGeo: twin.twinCity,
      status: "waiting",
    });
    expect(await submitCard(db, "me", me)).toMatchObject({ role: "B", pairKey: id });
    expect(id).not.toBe(`${await computeV6Key(me)}-0`);
  });

  it("matches twins who spaced an artist name differently", async () => {
    await submitCard(db, "me", { ...me, artistA: "Tate McRae" });
    const r = await submitCard(db, "twin", { ...twin, artistA: "Tate Mc Rae" });
    expect(r.role).toBe("B");
  });

  it("uses two commit rounds for a fresh create and one for a join", async () => {
    await submitCard(db, "me", me);
    expect(rounds.size).toBe(2);
    rounds.clear();
    commitRound = 0;
    await submitCard(db, "twin", twin);
    expect(rounds.size).toBe(1);
  });

  it("strips extra city fields and never stores the display name at submit", async () => {
    await submitCard(db, "me", {
      ...me,
      selfCity: { ...fallsChurch, region: "VA" } as City,
      displayName: "Wyatt",
    });
    const card = store.get("users/me")!;
    expect(card.selfGeo).toEqual(fallsChurch);
    expect("displayName" in card).toBe(false);
  });

  it("rejects invalid input before touching the database", async () => {
    await expect(submitCard(db, "me", { ...me, listeningDecade: 25 })).rejects.toThrow();
    expect(store.size).toBe(0);
  });
});

describe("matchesOldPair (a new profile against a card submitCard made)", () => {
  beforeEach(() => store.clear());

  const oldPair = async (input: typeof me) => {
    const r = await submitCard(db, "old", input);
    return { id: r.pairKey, ...store.get(`pairs/${r.pairKey}`) } as unknown as OldPair;
  };
  const asProfile = (c: typeof twin): TwinProfile => ({ ...c, selfStarSign: c.selfStarSign });

  it("finds my twin's old card from my side", async () => {
    expect(await matchesOldPair(asProfile(twin), await oldPair(me))).toBe(true);
  });

  it("allows ages within one year, like the rules", async () => {
    const pair = await oldPair(me);
    expect(await matchesOldPair({ ...asProfile(twin), selfAge: 31 }, pair)).toBe(true);
    expect(await matchesOldPair({ ...asProfile(twin), selfAge: 32 }, pair)).toBe(false);
    expect(await matchesOldPair({ ...asProfile(twin), twinAge: 28 }, pair)).toBe(false);
  });

  it("forgives a typo in one artist on either side", async () => {
    const pair = await oldPair({ ...me, artistA: "The Weekend" });
    expect(await matchesOldPair(asProfile(twin), pair)).toBe(true);
  });

  it("needs mirrored star signs", async () => {
    const pair = await oldPair({ ...me, twinStarSign: "virgo" as "leo" });
    expect(await matchesOldPair(asProfile(twin), pair)).toBe(false);
  });

  it("needs nearby cities", async () => {
    const pair = await oldPair(me);
    expect(await matchesOldPair({ ...asProfile(twin), selfCity: seattle }, pair)).toBe(false);
  });

  it("ignores cards without age hashes", async () => {
    const pair = await oldPair(me);
    expect(await matchesOldPair(asProfile(twin), { ...pair, aSelfAgeH: undefined })).toBe(false);
  });
});
