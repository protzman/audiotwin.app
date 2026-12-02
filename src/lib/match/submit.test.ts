import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { City } from "./schema";

// In-memory stand-in for Firestore that applies the same decisions as firestore.rules:
// one card per user, creates only into empty slots, joins only into waiting pairs whose
// creator is my mirror (cities near each other). Batches are atomic.
const store = new Map<string, Record<string, unknown>>();
let denyNextJoin = 0;

vi.mock("firebase/firestore", async () => {
  const { isNear } = await import("./pairKey");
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
          const next = new Map(store);
          for (const w of writes) {
            const cur = next.get(w.path);
            if (w.path.startsWith("users/")) {
              if (cur) deny(); // one card per account
            } else if (w.op === "set") {
              if (cur) deny(); // slot taken
            } else {
              if (denyNextJoin > 0) {
                denyNextJoin--;
                deny();
              }
              if (!cur) throw new FirestoreError("not-found");
              const card = writes.find((x) => x.path.startsWith("users/"))!.data;
              if (cur.memberB !== null) deny();
              if (!isNear(card.selfGeo as City, cur.aTwinGeo as City)) deny();
              if (!isNear(card.twinGeo as City, cur.aSelfGeo as City)) deny();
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

const fallsChurch: City = { id: 4758390, name: "Falls Church", cc: "US", lat: 38.88, lng: -77.17 };
const washington: City = { id: 4140963, name: "Washington", cc: "US", lat: 38.9, lng: -77.04 };
const seattle: City = { id: 5809844, name: "Seattle", cc: "US", lat: 47.61, lng: -122.33 };
const ghent: City = { id: 2797656, name: "Gent", cc: "BE", lat: 51.05, lng: 3.72 };
const antwerp: City = { id: 2803138, name: "Antwerpen", cc: "BE", lat: 51.22, lng: 4.4 };
const liege: City = { id: 2792413, name: "Liège", cc: "BE", lat: 50.63, lng: 5.57 };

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
    denyNextJoin = 0;
  });

  it("first person creates slot 0 and waits as A", async () => {
    const r = await submitCard(db, "me", me);
    expect(r).toMatchObject({ role: "A", alreadySubmitted: false });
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

  it("joins a waiting card created with a legacy (v3, order-sensitive) key, in either order", async () => {
    const { computePairKey } = await import("./pairKey");
    for (const [i, flipped] of [false, true].entries()) {
      store.clear();
      const legacy = `${await computePairKey(me, "v3")}-0`;
      store.set(`users/old${i}`, { pairKey: legacy, role: "A" });
      store.set(`pairs/${legacy}`, {
        memberA: `old${i}`,
        memberB: null,
        aSelfGeo: me.selfCity,
        aTwinGeo: me.twinCity,
        status: "waiting",
      });
      const t = flipped ? { ...twin, artistA: me.artistB, artistB: me.artistA } : twin;
      const r = await submitCard(db, `new${i}`, t);
      expect(r).toMatchObject({ role: "B", pairKey: legacy });
    }
  });

  it("joins a waiting v4 card (genre-hashed) when the same genre is entered", async () => {
    const { computePairKey } = await import("./pairKey");
    const legacy = `${await computePairKey(me, "v4")}-0`;
    store.set("users/old", { pairKey: legacy, role: "A" });
    store.set(`pairs/${legacy}`, {
      memberA: "old",
      memberB: null,
      aSelfGeo: me.selfCity,
      aTwinGeo: me.twinCity,
      status: "waiting",
    });
    const r = await submitCard(db, "new", { ...twin, topGenre: "r & b" });
    expect(r).toMatchObject({ role: "B", pairKey: legacy });
  });

  it("without a genre, skips legacy keys and waits under the v5 key", async () => {
    const { computePairKey } = await import("./pairKey");
    const legacy = `${await computePairKey(me, "v4")}-0`;
    store.set(`pairs/${legacy}`, {
      memberA: "old",
      memberB: null,
      aSelfGeo: me.selfCity,
      aTwinGeo: me.twinCity,
      status: "waiting",
    });
    const r = await submitCard(db, "new", { ...twin, topGenre: "" });
    expect(r.role).toBe("A");
    expect(r.pairKey).toBe(`${await computePairKey(twin)}-0`);
  });

  it("matches twins who typed different genres, or none (genre isn't in the v5 key)", async () => {
    const a = await submitCard(db, "me", { ...me, topGenre: "Hiphop" });
    const b = await submitCard(db, "twin", { ...twin, topGenre: "" });
    expect(b).toMatchObject({ role: "B", pairKey: a.pairKey });
  });

  it("matches when I've had a birthday since Wrapped (I type one higher than their slide)", async () => {
    const a = await submitCard(db, "me", me);
    const b = await submitCard(db, "twin", { ...twin, selfAge: twin.selfAge + 1 });
    expect(b).toMatchObject({ role: "B", pairKey: a.pairKey });
  });

  it("matches when the waiting twin typed their own age one higher", async () => {
    const a = await submitCard(db, "me", { ...me, selfAge: me.selfAge + 1 });
    const b = await submitCard(db, "twin", twin);
    expect(b).toMatchObject({ role: "B", pairKey: a.pairKey });
  });

  it("matches when both had a birthday since Wrapped", async () => {
    const a = await submitCard(db, "me", { ...me, selfAge: me.selfAge + 1 });
    const b = await submitCard(db, "twin", { ...twin, selfAge: twin.selfAge + 1 });
    expect(b).toMatchObject({ role: "B", pairKey: a.pairKey });
  });

  it("does not match ages two years off, or one year off in the other direction", async () => {
    await submitCard(db, "me", me);
    expect((await submitCard(db, "t2", { ...twin, selfAge: twin.selfAge + 2 })).role).toBe("A");
    expect((await submitCard(db, "t3", { ...twin, selfAge: twin.selfAge - 1 })).role).toBe("A");
  });

  it("creates new pairs under the exact key, never an age variant", async () => {
    const { computePairKey } = await import("./pairKey");
    const r = await submitCard(db, "me", me);
    expect(r.pairKey).toBe(`${await computePairKey(me)}-0`);
  });

  it("works in either order", async () => {
    const b = await submitCard(db, "twin", twin);
    const a = await submitCard(db, "me", me);
    expect(b.role).toBe("A");
    expect(a).toMatchObject({ role: "B", pairKey: b.pairKey });
  });

  it("a different pair with the same artists and countries gets its own slot", async () => {
    await submitCard(db, "me", me);
    // Seattle ↔ Antwerp: same shared fields, same countries, different cities.
    const other = await submitCard(db, "s", { ...shared, selfCity: seattle, twinCity: antwerp });
    expect(other.role).toBe("A");
    expect(other.pairKey.endsWith("-1")).toBe(true);
    // Their twin finds slot 1; mine still finds slot 0.
    const otherTwin = await submitCard(db, "a", {
      ...shared,
      selfCity: antwerp,
      twinCity: seattle,
    });
    expect(otherTwin).toMatchObject({ role: "B", pairKey: other.pairKey });
    const myTwin = await submitCard(db, "twin", twin);
    expect(myTwin.role).toBe("B");
    expect(myTwin.pairKey.endsWith("-0")).toBe(true);
  });

  it("does not match cities that are too far apart", async () => {
    await submitCard(db, "me", me);
    const far = await submitCard(db, "x", { ...shared, selfCity: liege, twinCity: seattle });
    expect(far.role).toBe("A"); // new slot, not joined to mine
  });

  it("a third look-alike after the pair is full gets a new slot, not a seat", async () => {
    const a = await submitCard(db, "me", me);
    await submitCard(db, "twin", twin);
    const c = await submitCard(db, "copycat", twin);
    expect(c.pairKey).not.toBe(a.pairKey);
    expect(store.get(`pairs/${a.pairKey}`)).toMatchObject({ memberA: "me", memberB: "twin" });
  });

  it("gets a conflict card when every slot is taken", async () => {
    for (let i = 0; i < 5; i++) await submitCard(db, `u${i}`, me);
    const r = await submitCard(db, "late", { ...shared, selfCity: seattle, twinCity: liege });
    expect(r.role).toBe("conflict");
    expect(store.get("users/late")).toMatchObject({ role: "conflict" });
  });

  it("returns the existing card instead of resubmitting", async () => {
    const first = await submitCard(db, "me", me);
    const again = await submitCard(db, "me", { ...me, topGenre: "pop" });
    expect(again).toEqual({ role: "A", pairKey: first.pairKey, alreadySubmitted: true });
  });

  it("retries the join after losing a create race to the twin", async () => {
    await submitCard(db, "me", me);
    denyNextJoin = 1; // twin's first join attempt bounces (e.g. my pair wasn't visible yet)
    const b = await submitCard(db, "twin", twin);
    expect(b.role).toBe("B");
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
