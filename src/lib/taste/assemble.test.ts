import { describe, expect, it } from "vite-plus/test";
import { makeAliases, profileKeys, sharedArtists } from "./assemble";
import type { Counts, TasteProfile } from "./score";

const p = (uid: string, topArtists: string[], songArtists: string[] = []): TasteProfile => ({
  uid,
  topArtists,
  songs: songArtists.map((a, i) => ({ title: `Song ${i}`, artists: [a] })),
});
const counts: Counts = {
  profiles: 1000,
  artists: { taylorswift: 400, siamese: 3, sarahklang: 4, ares: 20 },
  songs: {},
};

describe("profileKeys", () => {
  it("dedupes artists across top artists and song credits", () => {
    const { artistKeys, songKeys } = profileKeys(
      p("a", ["Siamese", "Ares"], ["Siamese", "Spacey Jane"]),
    );
    expect(artistKeys).toEqual(["siamese", "ares", "spaceyjane"]);
    expect(songKeys).toHaveLength(2);
  });
});

describe("sharedArtists", () => {
  it("puts niche artists shared by everyone before mainstream ones", () => {
    const shared = sharedArtists(
      [
        p("a", ["Taylor Swift", "Siamese", "Sarah Klang"]),
        p("b", ["Taylor Swift", "Siamese", "Sarah Klang"]),
        p("c", ["Taylor Swift", "Siamese", "Ares"]),
      ],
      counts,
    );
    expect(shared[0]).toBe("Siamese");
    expect(shared.at(-1)).toBe("Taylor Swift");
    expect(shared).not.toContain("Ares");
  });
});

describe("makeAliases", () => {
  it("gives everyone a unique name and keeps existing ones", () => {
    const first = makeAliases(["a", "b"]);
    const more = makeAliases(["a", "b", "c", "d", "e"], first);
    expect(more.a).toBe(first.a);
    expect(new Set(Object.values(more)).size).toBe(5);
  });
});
