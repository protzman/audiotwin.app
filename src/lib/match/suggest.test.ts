import { describe, expect, it } from "vite-plus/test";
import { suggestArtist } from "./suggest";

const names = ["Chappell Roan", "The Weeknd", "Laufey", "Tate McRae", "Kesha", "Lorde"];

describe("suggestArtist", () => {
  it.each([
    ["Chappel Roan", "Chappell Roan"],
    ["chapel roan", "Chappell Roan"], // two edits, long name
    ["The Weekend", "The Weeknd"],
    ["laffey", "Laufey"],
    ["Tate McRay", "Tate McRae"],
  ])("suggests %s → %s", (typed, expected) => {
    expect(suggestArtist(typed, names)).toBe(expected);
  });

  it.each(["Chappell Roan", "chappell roan", "the weeknd", "Tate Mc Rae", "TATE MCRAE"])(
    "stays quiet for a known spelling: %s",
    (typed) => expect(suggestArtist(typed, names)).toBeNull(),
  );

  it("stays quiet for short names, which are often other real artists", () => {
    expect(suggestArtist("Keshi", names)).toBeNull();
    expect(suggestArtist("Lords", names)).toBeNull();
  });

  it("stays quiet for artists unlike any known one", () => {
    expect(suggestArtist("Radiohead", names)).toBeNull();
  });

  it("uses the bundled list by default", () => {
    expect(suggestArtist("Chappel Roan")).toBe("Chappell Roan");
  });
});
