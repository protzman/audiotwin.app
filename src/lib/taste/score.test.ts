import { describe, expect, it } from "vite-plus/test";
import { tasteKey } from "./key";
import {
  artistSet,
  DEFAULT_T,
  exactKey,
  exactOneQualifies,
  findGroupFor,
  isMainstream,
  pairScore,
  qualifies,
  songKey,
  weight,
  type Counts,
  type TasteProfile,
} from "./score";

const profile = (
  uid: string,
  topArtists: string[] = [],
  songs: TasteProfile["songs"] = [],
): TasteProfile => ({ uid, topArtists, songs });

function countsFor(artists: Record<string, number>, songs: Record<string, number> = {}): Counts {
  return {
    profiles: 10_000,
    artists: Object.fromEntries(Object.entries(artists).map(([name, n]) => [tasteKey(name), n])),
    songs,
  };
}

describe("taste keys and artist sets", () => {
  it("ignores top-five order, whitespace, case and accents", () => {
    expect(exactKey(["Beyoncé", "Sigur Rós", "Spacey Jane", "Maja Francis", "Siamese"])).toBe(
      exactKey(["SIAMESE", " majafrancis ", "SpaceyJane", " SIGUR   ros ", "BEYONCE"]),
    );
    expect(exactKey(["E", "D", "C", "B", "A"])).toBe("a|b|c|d|e");
  });

  it("requires five distinct, nonempty artist keys", () => {
    expect(exactKey([])).toBeNull();
    expect(exactKey(["A", "B", "C", "D"])).toBeNull();
    expect(exactKey(["A", "B", "C", "D", " \t "])).toBeNull();
    expect(exactKey(["Beyoncé", "BEYONCE", "B", "C", "D"])).toBeNull();
    expect(exactKey(["A", "B", "C", "D", "E", "F"])).toBeNull();
  });

  it("keys songs by normalized title and primary artist, not the featured artists", () => {
    expect(songKey("  Hómé ", ["Beyoncé", "Feature"])).toBe(songKey("HOME", ["BEYONCE"]));
    expect(songKey("Cherry Blossom", ["Spacey Jane"])).toBe(
      songKey("CherryBlossom", ["SpaceyJane"]),
    );
    expect(songKey("Stay", ["Artist A"])).not.toBe(songKey("Stay", ["Artist B"]));
  });

  it("unites both lists, including features, and remembers rank and reinforcement", () => {
    const artists = artistSet(
      profile(
        "a",
        ["Beyoncé", "Spacey Jane", "BEYONCE", "  "],
        [
          { title: "One", artists: ["Beyonce", "Sigur Rós", ""] },
          { title: "Two", artists: ["SIGUR ROS"] },
        ],
      ),
    );
    expect([...artists]).toEqual([
      ["beyonce", { topRank: 1, inSongs: true }],
      ["spaceyjane", { topRank: 2, inSongs: false }],
      ["sigurros", { topRank: null, inSongs: true }],
    ]);
  });
});

describe("rarity", () => {
  it("uses natural-log IDF", () => {
    expect(weight(10, 10_000)).toBeCloseTo(Math.log(1000));
    expect(weight(9000, 10_000)).toBeCloseTo(0.10536);
  });

  it.each([
    [0, 10_000],
    [-1, 10_000],
    [1, 0],
    [1, -1],
    [10_001, 10_000],
    [NaN, 10_000],
    [1, NaN],
    [Infinity, 10_000],
    [1, Infinity],
  ])("gives no weight to invalid or inconsistent counts (%s / %s)", (count, n) => {
    expect(weight(count, n)).toBe(0);
  });

  it("uses a strict 2% mainstream boundary and supports a custom cutoff", () => {
    const counts = countsFor({ Boundary: 200, Above: 201, Popular: 1000 });
    expect(isMainstream("boundary", counts)).toBe(false);
    expect(isMainstream("above", counts)).toBe(true);
    expect(isMainstream("popular", counts, 0.1)).toBe(false);
  });

  it("supports Maps as well as records", () => {
    const song = { title: "Deep cut", artists: ["Popular"] };
    const counts = countsFor({ Popular: 9000 }, { [songKey(song.title, song.artists)]: 20 });
    const mapCounts: Counts = {
      profiles: counts.profiles,
      artists: new Map([["popular", 9000]]),
      songs: new Map([[songKey(song.title, song.artists), 20]]),
    };
    const a = profile("a", ["Popular"], [song]);
    const b = profile("b", ["Popular"], [song]);
    expect(isMainstream("popular", mapCounts)).toBe(true);
    expect(pairScore(a, b, mapCounts)).toEqual(pairScore(a, b, counts));
  });

  it("does not mistake absent counters or inherited object properties for niche evidence", () => {
    const counts = countsFor({});
    expect(isMainstream("missing", counts)).toBe(true);
    expect(isMainstream("constructor", counts)).toBe(true);
    expect(isMainstream("missing", { ...counts, profiles: 0 })).toBe(true);
    expect(pairScore(profile("a", ["Missing"]), profile("b", ["Missing"]), counts)).toEqual({
      score: 0.1,
      distinctive: false,
    });
  });
});

describe("exact one-on-one", () => {
  const artists = ["Taylor Swift", "Bad Bunny", "Drake", "Beyoncé", "The Weeknd"];
  const a = profile("a", artists);
  const b = profile("b", [...artists].reverse());

  it("never qualifies five mainstream artists, even with a distinctive shared song", () => {
    const counts = countsFor(Object.fromEntries(artists.map((artist) => [artist, 3000])), {
      [songKey("Deep cut", ["Taylor Swift"])]: 2,
    });
    const songs = [{ title: "Deep cut", artists: ["Taylor Swift"] }];
    expect(exactOneQualifies({ ...a, songs }, { ...b, songs }, counts)).toBe(false);
  });

  it("qualifies the same top five only when one of them is non-mainstream", () => {
    const counts = countsFor({
      ...Object.fromEntries(artists.map((artist) => [artist, 3000])),
      "The Weeknd": 100,
    });
    expect(exactOneQualifies(a, b, counts)).toBe(true);
    expect(exactOneQualifies(a, profile("c", [...artists.slice(0, 4), "Other"]), counts)).toBe(
      false,
    );
    expect(exactOneQualifies(profile("c"), profile("d"), counts)).toBe(false);
  });
});

describe("pair scoring", () => {
  const counts = countsFor({ Niche: 20, Popular: 9000, Other: 100 });

  it("gates mainstream-only overlap even if the threshold is zero", () => {
    const a = profile("a", ["Popular"]);
    const b = profile("b", ["Popular"]);
    expect(pairScore(a, b, counts).distinctive).toBe(false);
    expect(qualifies(a, b, counts, 0)).toBe(false);
  });

  it("prefers niche overlap over mainstream overlap", () => {
    const me = profile("me", ["Niche", "Popular"]);
    const niche = profile("niche", ["Niche"]);
    const popular = profile("popular", ["Popular"]);
    expect(pairScore(me, niche, counts).score).toBeGreaterThan(
      pairScore(me, popular, counts).score,
    );
    expect(qualifies(me, niche, counts)).toBe(true);
    expect(qualifies(me, popular, counts)).toBe(false);
    expect(DEFAULT_T).toBeGreaterThan(0);
  });

  it("requires the score threshold as well as distinctive overlap, inclusively", () => {
    const a = profile("a", ["Niche"]);
    const b = profile("b", ["Niche"]);
    const { score } = pairScore(a, b, counts);
    expect(qualifies(a, b, counts, score)).toBe(true);
    expect(qualifies(a, b, counts, score + 0.001)).toBe(false);
  });

  it("adds little for a mainstream artist's hit and substantial weight for a deep cut", () => {
    const hit = { title: "Hit", artists: ["Popular"] };
    const deep = { title: "Deep cut", artists: ["Popular"] };
    const songCounts = countsFor(
      { Popular: 9000 },
      { [songKey(hit.title, hit.artists)]: 8990, [songKey(deep.title, deep.artists)]: 20 },
    );
    // Different songs keep the same artist reinforcement in the baseline comparison.
    const a = profile("a", [], [hit]);
    const baseline = pairScore(a, profile("b", [], [deep]), songCounts);
    const hitMatch = pairScore(a, profile("b", [], [hit]), songCounts);
    const deepMatch = pairScore(profile("a", [], [deep]), profile("b", [], [deep]), songCounts);
    expect(hitMatch.score - baseline.score).toBeCloseTo(Math.log(9000 / 8990));
    expect(hitMatch.score - baseline.score).toBeLessThan(0.01);
    expect(hitMatch.distinctive).toBe(false);
    expect(deepMatch.score - baseline.score).toBeCloseTo(Math.log(9000 / 20));
    expect(deepMatch.distinctive).toBe(true);
  });

  it("does not make a song distinctive just because its global share is below 2%", () => {
    const song = { title: "Scene hit", artists: ["Scene"] };
    const sceneCounts = countsFor({ Scene: 1000 }, { [songKey(song.title, song.artists)]: 100 });
    const a = profile("a", [], [song]);
    const b = profile("b", [], [song]);
    expect(pairScore(a, b, sceneCounts).score).toBeGreaterThan(0);
    expect(qualifies(a, b, sceneCounts, 0)).toBe(false);
  });

  it("does not infer song rarity from missing song or artist counters", () => {
    const song = { title: "Unknown", artists: ["Popular"] };
    const a = profile("a", [], [song]);
    const b = profile("b", [], [song]);
    expect(pairScore(a, b, counts).distinctive).toBe(false);
    expect(pairScore(a, b, countsFor({}, { [songKey(song.title, song.artists)]: 2 }))).toEqual({
      score: 0,
      distinctive: false,
    });
  });

  it("rewards an artist appearing in both lists without counting it twice", () => {
    const topOnly = profile("a", ["Niche"]);
    const reinforced = profile("a", ["Niche"], [{ title: "One", artists: ["Niche"] }]);
    const other = profile("b", ["Niche"], [{ title: "Two", artists: ["Niche"] }]);
    expect(
      pairScore(reinforced, other, counts).score - pairScore(topOnly, other, counts).score,
    ).toBeCloseTo(weight(20, 10_000) * 0.25);
    expect(
      pairScore(
        {
          ...reinforced,
          topArtists: ["Niche", "NICHE"],
          songs: [...reinforced.songs, ...reinforced.songs],
        },
        other,
        counts,
      ),
    ).toEqual(pairScore(reinforced, other, counts));
  });

  it("adds a small rank bonus for both ranking an artist highly", () => {
    const a = profile("a", ["Niche"]);
    const high = pairScore(a, profile("b", ["Niche"]), counts);
    const low = pairScore(a, profile("b", ["A", "B", "C", "D", "Niche"]), counts);
    expect(high.score - low.score).toBeCloseTo(0.08);
    expect(high.score - low.score).toBeLessThan(0.1);
  });

  it("ignores incomplete and duplicate songs, and does not collide generic titles", () => {
    const song = { title: "Home", artists: ["Popular"] };
    const songCounts = countsFor(
      { Popular: 9000, Other: 9000 },
      { [songKey("Home", ["Popular"])]: 2 },
    );
    const a = profile("a", [], [song]);
    expect(pairScore(a, profile("b", [], [song, song]), songCounts)).toEqual(
      pairScore(a, profile("b", [], [song]), songCounts),
    );
    expect(
      pairScore(a, profile("b", [], [{ title: "Home", artists: ["Other"] }]), songCounts),
    ).toEqual({
      score: 0,
      distinctive: false,
    });
    const incomplete = profile(
      "a",
      [],
      [
        { title: "Home", artists: [] },
        { title: "", artists: ["Popular"] },
      ],
    );
    expect(pairScore(incomplete, { ...incomplete, uid: "b" }, songCounts).distinctive).toBe(false);
  });

  it("is symmetric, deterministic and leaves profiles and counters unchanged", () => {
    const song = { title: "Deep cut", artists: ["Niche", "Other"] };
    const a = profile("a", ["Niche", "Popular"], [song]);
    const b = profile("b", ["Popular", "Niche"], [song]);
    const snapshot = JSON.stringify({ a, b, counts });
    expect(pairScore(a, b, counts)).toEqual(pairScore(b, a, counts));
    expect(pairScore(a, b, counts)).toEqual(pairScore(a, b, counts));
    expect(JSON.stringify({ a, b, counts })).toBe(snapshot);
  });
});

describe("groups", () => {
  const counts = countsFor({ Niche: 20, Other: 20, Third: 20 });
  const me = profile("me", ["Niche", "Other", "Third"]);
  const a = profile("a", ["Niche"]);
  const b = profile("b", ["Niche"]);
  const c = profile("c", ["Niche"]);
  const d = profile("d", ["Niche"]);
  const e = profile("e", ["Niche"]);

  it("creates a trio only when all three pairs qualify", () => {
    expect(findGroupFor(me, [a, b], [], [], counts)).toEqual({ create: ["a", "b"] });
    const other = profile("other", ["Other"]);
    expect(qualifies(me, a, counts)).toBe(true);
    expect(qualifies(me, other, counts)).toBe(true);
    expect(findGroupFor(me, [a, other], [], [], counts)).toBeNull();
  });

  it("checks every pair in an open group, including existing members", () => {
    const other = profile("other", ["Other"]);
    expect(findGroupFor(me, [], [{ id: "bad", members: [a, other, b] }], [], counts)).toBeNull();
    expect(findGroupFor(me, [], [{ id: "good", members: [a, b, c] }], [], counts)).toEqual({
      join: "good",
    });
    expect(
      findGroupFor(
        profile("outsider", ["Third"]),
        [],
        [{ id: "good", members: [a, b, c] }],
        [],
        counts,
      ),
    ).toBeNull();
  });

  it("allows the fifth member but refuses a sixth", () => {
    expect(findGroupFor(me, [], [{ id: "four", members: [a, b, c, d] }], [], counts)).toEqual({
      join: "four",
    });
    expect(findGroupFor(me, [], [{ id: "five", members: [a, b, c, d, e] }], [], counts)).toBeNull();
  });

  it("refuses a fourth membership and allows a third", () => {
    const memberships = ["one", "two", "three"].map((id) => ({
      id,
      members: ["me", `${id}-a`, `${id}-b`],
    }));
    const open = [{ id: "open", members: [a, b, c] }];
    expect(findGroupFor(me, [a, b], open, memberships, counts)).toBeNull();
    expect(findGroupFor(me, [a, b], [], memberships, counts)).toBeNull();
    expect(findGroupFor(me, [], open, memberships.slice(0, 2), counts)).toEqual({ join: "open" });
  });

  it("refuses groups sharing two other members with an existing group", () => {
    const mine = [{ id: "mine", members: ["me", "a", "b", "unrelated"] }];
    expect(findGroupFor(me, [a, b], [], mine, counts)).toBeNull();
    expect(findGroupFor(me, [], [{ id: "overlap", members: [a, b, c] }], mine, counts)).toBeNull();
    expect(findGroupFor(me, [a, c], [], mine, counts)).toEqual({ create: ["a", "c"] });
    expect(findGroupFor(me, [], [{ id: "one-shared", members: [a, c, d] }], mine, counts)).toEqual({
      join: "one-shared",
    });
  });

  it("does not count sharing one different member with each existing group as two", () => {
    const mine = [
      { id: "one", members: ["me", "a", "x"] },
      { id: "two", members: ["me", "b", "y"] },
    ];
    expect(findGroupFor(me, [a, b], [], mine, counts)).toEqual({ create: ["a", "b"] });
  });

  it("prefers joining an eligible open group over creating a trio", () => {
    const strong = [profile("x", ["Niche", "Other"]), profile("y", ["Niche", "Other"])];
    expect(findGroupFor(me, strong, [{ id: "open", members: [a, b, c] }], [], counts)).toEqual({
      join: "open",
    });
  });

  it("chooses the highest total score among open groups and among trios", () => {
    const strong = [
      profile("x", ["Niche", "Other"]),
      profile("y", ["Niche", "Other"]),
      profile("z", ["Niche", "Other"]),
    ];
    expect(
      findGroupFor(
        me,
        [],
        [
          { id: "weak", members: [a, b, c] },
          { id: "strong", members: strong },
        ],
        [],
        counts,
      ),
    ).toEqual({ join: "strong" });
    expect(findGroupFor(me, [a, ...strong.slice(0, 2)], [], [], counts)).toEqual({
      create: ["x", "y"],
    });
  });

  it("sums candidate-to-candidate scores, not just their scores with me", () => {
    const localCounts = countsFor({ Niche: 20, Popular: 9000, Hidden: 20 });
    const localMe = profile("me", ["Niche", "Popular"]);
    const generic = profile("a", ["Niche", "Popular"]);
    const left = profile("left", ["Niche", "Hidden"]);
    const right = profile("right", ["Niche", "Hidden"]);
    expect(pairScore(localMe, generic, localCounts).score).toBeGreaterThan(
      pairScore(localMe, left, localCounts).score,
    );
    expect(findGroupFor(localMe, [generic, left, right], [], [], localCounts)).toEqual({
      create: ["left", "right"],
    });
  });

  it("resolves ties consistently when input order changes", () => {
    expect(findGroupFor(me, [c, b, a], [], [], counts)).toEqual({ create: ["a", "b"] });
    expect(findGroupFor(me, [a, b, c], [], [], counts)).toEqual({ create: ["a", "b"] });
    const open = [
      { id: "z", members: [c, b, a] },
      { id: "a", members: [a, b, c] },
    ];
    expect(findGroupFor(me, [], open, [], counts)).toEqual({ join: "a" });
  });

  it("keeps tied group selection stable across member permutations without mutating inputs", () => {
    const members = [a, profile("b", ["Other", "Niche"]), profile("c", ["Niche", "Third"])];
    const permutations = [
      [members[0], members[1], members[2]],
      [members[0], members[2], members[1]],
      [members[1], members[0], members[2]],
      [members[1], members[2], members[0]],
      [members[2], members[0], members[1]],
      [members[2], members[1], members[0]],
    ];
    for (const permutation of permutations) {
      const open = [
        { id: "z", members: permutation },
        { id: "a", members },
      ];
      const snapshot = JSON.stringify(open);
      expect(findGroupFor(me, [], open, [], counts)).toEqual({ join: "a" });
      expect(JSON.stringify(open)).toBe(snapshot);
    }
  });

  it("excludes self, duplicate people, and existing group IDs", () => {
    expect(findGroupFor(me, [me, a, a], [], [], counts)).toBeNull();
    expect(findGroupFor(me, [], [{ id: "duplicate", members: [a, a, b] }], [], counts)).toBeNull();
    expect(
      findGroupFor(me, [], [{ id: "already-in", members: [a, b, me] }], [], counts),
    ).toBeNull();
    expect(
      findGroupFor(
        me,
        [],
        [{ id: "mine", members: [a, b, c] }],
        [{ id: "mine", members: [] }],
        counts,
      ),
    ).toBeNull();
  });

  it("does not form a group with fewer than three people", () => {
    expect(findGroupFor(me, [a], [], [], counts)).toBeNull();
    expect(findGroupFor(me, [], [{ id: "one", members: [a] }], [], counts)).toBeNull();
  });
});

describe("avoid", () => {
  const counts = countsFor({ Niche: 20 });
  const me = profile("me", ["Niche"]);
  const a = profile("a", ["Niche"]);
  const b = profile("b", ["Niche"]);
  const c = profile("c", ["Niche"]);
  const pairs = (list: [string, string][]) => (x: string, y: string) =>
    list.some(([p, q]) => (p === x && q === y) || (p === y && q === x));

  it("never puts two candidates who avoid each other in a new trio", () => {
    expect(findGroupFor(me, [a, b], [], [], counts, DEFAULT_T, pairs([["a", "b"]]))).toBeNull();
    expect(findGroupFor(me, [a, b, c], [], [], counts, DEFAULT_T, pairs([["a", "b"]]))).toEqual({
      create: ["a", "c"],
    });
  });

  it("skips candidates and open groups with someone I avoid", () => {
    expect(findGroupFor(me, [a, b], [], [], counts, DEFAULT_T, pairs([["me", "a"]]))).toBeNull();
    const group = { id: "g", members: [a, b] };
    expect(findGroupFor(me, [], [group], [], counts, DEFAULT_T, pairs([["me", "b"]]))).toBeNull();
    expect(findGroupFor(me, [], [group], [], counts)).toEqual({ join: "g" });
  });
});

describe("cold-start prior from twin pairs", () => {
  const top = ["Taylor Swift", "Drake", "Bad Bunny", "The Weeknd", "SZA"];
  const small: Counts = {
    profiles: 40,
    artists: Object.fromEntries(top.map((name) => [tasteKey(name), 9])),
    songs: {},
  };

  it("without a prior, five chart-toppers pass in a small pool", () => {
    expect(exactOneQualifies(profile("a", top), profile("b", top), small)).toBe(true);
  });

  it("with a prior, artists popular on twin pairs are mainstream from day one", () => {
    const prior = {
      pairs: 5000,
      artists: Object.fromEntries(top.map((name) => [tasteKey(name), 400])),
    };
    const counts = { ...small, prior };
    expect(isMainstream(tasteKey("Drake"), counts)).toBe(true);
    expect(exactOneQualifies(profile("a", top), profile("b", top), counts)).toBe(false);
    // A rare artist stays distinctive.
    const mixed = [...top.slice(0, 4), "Sarah Klang"];
    const withRare = {
      ...counts,
      artists: { ...(counts.artists as Record<string, number>), [tasteKey("Sarah Klang")]: 2 },
    };
    expect(exactOneQualifies(profile("a", mixed), profile("b", mixed), withRare)).toBe(true);
  });

  it("a prior below the floor or share never makes an artist mainstream", () => {
    const counts = { ...small, prior: { pairs: 5000, artists: { [tasteKey("Drake")]: 9 } } };
    expect(isMainstream(tasteKey("Drake"), counts)).toBe(false);
  });
});
