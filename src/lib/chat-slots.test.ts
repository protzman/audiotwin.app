import { describe, expect, it } from "vite-plus/test";
import { buildChatSlots } from "./chat-slots";

const activePair = { memberA: "me", memberB: "twin", status: "active" as const };

describe("inbox slots", () => {
  it("keeps all five slots visible while waiting, with no navigation targets", () => {
    const slots = buildChatSlots({ uid: "me", pair: null });
    expect(slots.map(({ id, kind, state }) => ({ id, kind, state }))).toEqual([
      { id: "twin", kind: "twin", state: "waiting" },
      { id: "one", kind: "one", state: "waiting" },
      { id: "group-1", kind: "group", state: "waiting" },
      { id: "group-2", kind: "group", state: "waiting" },
      { id: "group-3", kind: "group", state: "waiting" },
    ]);
    expect(slots.every((slot) => !slot.href && slot.subtitle)).toBe(true);
  });

  it("opens the twin chat for either member, leaving taste slots unavailable", () => {
    for (const uid of ["me", "twin"]) {
      const slots = buildChatSlots({ uid, pair: activePair, twinSubtitle: "Berlin ⟷ Madrid" });
      expect(slots.filter((slot) => slot.href).map((slot) => slot.href)).toEqual(["/chat/twin"]);
      expect(slots[0]).toMatchObject({ state: "active", subtitle: "Berlin ⟷ Madrid" });
    }
  });

  it("keeps blocked conversations accessible for history and reporting", () => {
    const [twin] = buildChatSlots({ uid: "me", pair: { ...activePair, status: "blocked" } });
    expect(twin).toMatchObject({ state: "active", href: "/chat/twin" });
  });

  it("does not open an unmatched pair or a pair belonging to other users", () => {
    for (const pair of [
      { ...activePair, memberB: null, status: "waiting" as const },
      { ...activePair, status: "waiting" as const },
      { ...activePair, memberA: "other" },
    ]) {
      expect(buildChatSlots({ uid: "me", pair })[0]).toMatchObject({ state: "waiting" });
      expect(buildChatSlots({ uid: "me", pair })[0].href).toBeUndefined();
    }
  });

  it("opens taste matches by id and keeps empty group slots waiting", () => {
    const doc = (kind: "one" | "group", members: string[]) => ({
      kind,
      members,
      left: [],
      aliases: {},
      shared: ["Siamese"],
      status: "active" as const,
      open: true,
      createdAt: null as never,
    });
    const slots = buildChatSlots({
      uid: "me",
      pair: activePair,
      taste: {
        profile: { wantOne: true, wantGroups: true },
        one: null,
        groups: [
          { id: "g1", doc: doc("group", ["me", "a", "b"]) },
          { id: "g2", doc: doc("group", ["me", "c", "d", "e"]) },
        ],
      },
    });
    expect(slots.map((s) => s.href)).toEqual([
      "/chat/twin",
      undefined,
      "/chat/g1",
      "/chat/g2",
      undefined,
    ]);
    expect(slots[2].subtitle).toContain("Siamese");
  });

  it("says when a kind of match was not chosen", () => {
    const slots = buildChatSlots({
      uid: "me",
      pair: null,
      taste: { profile: { wantOne: false, wantGroups: true }, one: null, groups: [] },
    });
    expect(slots[1].subtitle).not.toBe(slots[2].subtitle);
  });
});
