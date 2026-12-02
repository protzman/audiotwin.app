import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { City } from "./schema";

// In-memory stand-in for Firestore: each batch either commits atomically or throws
// "permission-denied", mimicking the outcomes the security rules produce.
const store = new Map<string, Record<string, unknown>>();
let denyNext: Array<"join" | "create"> = [];

vi.mock("firebase/firestore", () => {
  class FirestoreError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }
  return {
    FirestoreError,
    serverTimestamp: () => "TS",
    doc: (_db: unknown, ...path: string[]) => ({ path: path.join("/") }),
    getDoc: async (ref: { path: string }) => ({
      exists: () => store.has(ref.path),
      data: () => store.get(ref.path),
    }),
    writeBatch: () => {
      const ops: Array<() => void> = [];
      let kind: "join" | "create" | "conflict" = "conflict";
      return {
        set(ref: { path: string }, data: Record<string, unknown>) {
          if (ref.path.startsWith("pairs/")) {
            kind = "create";
            ops.push(() => {
              if (store.has(ref.path)) throw new FirestoreError("permission-denied");
              store.set(ref.path, data);
            });
          } else ops.push(() => store.set(ref.path, data));
        },
        update(ref: { path: string }, data: Record<string, unknown>) {
          kind = "join";
          ops.push(() => {
            const cur = store.get(ref.path);
            if (!cur) throw new FirestoreError("not-found");
            if (cur.memberB !== null) throw new FirestoreError("permission-denied");
            store.set(ref.path, { ...cur, ...data });
          });
        },
        async commit() {
          if (denyNext[0] === kind) {
            denyNext.shift();
            throw new FirestoreError("permission-denied");
          }
          const snapshot = new Map(store);
          try {
            ops.forEach((op) => op());
          } catch (e) {
            store.clear();
            snapshot.forEach((v, k) => store.set(k, v));
            throw e;
          }
        },
      };
    },
  };
});

const { submitCard } = await import("./submit");

const austin: City = { id: 4671654, name: "Austin", cc: "US", lat: 30.27, lng: -97.74 };
const lisbon: City = { id: 2267057, name: "Lisbon", cc: "PT", lat: 38.72, lng: -9.14 };
const shared = { artistA: "The Weeknd", artistB: "Beyoncé", listeningDecade: 20, topGenre: "R&B" };
const cardA = { ...shared, selfCity: austin, twinCity: lisbon };
const cardB = { ...shared, selfCity: lisbon, twinCity: austin };
const db = {} as never;

describe("submitCard", () => {
  beforeEach(() => {
    store.clear();
    denyNext = [];
  });

  it("first person creates the pair and waits as A", async () => {
    const r = await submitCard(db, "alice", cardA);
    expect(r).toMatchObject({ role: "A", alreadySubmitted: false });
    expect(store.get(`pairs/${r.pairKey}`)).toMatchObject({
      memberA: "alice",
      memberB: null,
      status: "waiting",
    });
    expect(store.get("users/alice")).toMatchObject({ role: "A", pairKey: r.pairKey });
  });

  it("mirrored twin joins as B and activates the pair", async () => {
    const a = await submitCard(db, "alice", cardA);
    const b = await submitCard(db, "bob", cardB);
    expect(b).toMatchObject({ role: "B", pairKey: a.pairKey });
    expect(store.get(`pairs/${a.pairKey}`)).toMatchObject({ memberB: "bob", status: "active" });
  });

  it("a third person gets a conflict card", async () => {
    await submitCard(db, "alice", cardA);
    await submitCard(db, "bob", cardB);
    const c = await submitCard(db, "carol", cardB);
    expect(c.role).toBe("conflict");
    expect(store.get("users/carol")).toMatchObject({ role: "conflict" });
  });

  it("returns the existing card instead of resubmitting", async () => {
    const first = await submitCard(db, "alice", cardA);
    const again = await submitCard(db, "alice", { ...cardA, topGenre: "pop" });
    expect(again).toEqual({ role: "A", pairKey: first.pairKey, alreadySubmitted: true });
  });

  it("retries the join after losing a create race to the twin", async () => {
    await submitCard(db, "alice", cardA);
    // bob's first join is rejected (e.g. alice's pair wasn't visible yet), then his create
    // collides with alice's pair, then the retried join succeeds.
    denyNext = ["join"];
    const b = await submitCard(db, "bob", cardB);
    expect(b.role).toBe("B");
  });

  it("strips extra city fields and omits an empty display name", async () => {
    await submitCard(db, "alice", {
      ...cardA,
      selfCity: { ...austin, pop: 900000 } as City,
      displayName: "  ",
    });
    const card = store.get("users/alice")!;
    expect(card.selfGeo).toEqual(austin);
    expect("displayName" in card).toBe(false);
  });

  it("rejects invalid input before touching the database", async () => {
    await expect(submitCard(db, "alice", { ...cardA, listeningDecade: 25 })).rejects.toThrow();
    expect(store.size).toBe(0);
  });

  it("does not swallow network errors", async () => {
    const { FirestoreError } = await import("firebase/firestore");
    const spy = vi.spyOn(Map.prototype, "has").mockImplementationOnce(() => {
      throw new (FirestoreError as unknown as new (c: string) => Error)("unavailable");
    });
    await expect(submitCard(db, "alice", cardA)).rejects.toThrow("unavailable");
    spy.mockRestore();
  });
});
