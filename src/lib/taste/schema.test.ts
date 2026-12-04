import { describe, expect, it } from "vite-plus/test";
import { tasteInputSchema } from "./schema";
import { draftToInput, emptyDraft } from "./draft";

const valid = {
  topArtists: ["Sarah Klang", "Ares", "Siamese", "Maja Francis", "Spacey Jane"],
  songs: [
    { title: "Forever Is Not That Long", artists: ["Jelly Crystal", "Nicole Sabouné"] },
    { title: "Chemistry", artists: ["Siamese"] },
    { title: "Cherry Blossom", artists: ["Empire Of The Sun"] },
    { title: "Happy Ending", artists: ["Jelly Crystal", "Alice Boman"] },
    { title: "Predator", artists: ["Siamese"] },
  ],
  want: "both" as const,
};

describe("tasteInputSchema", () => {
  it("accepts a full profile and adds the order-independent exactKey", () => {
    const a = tasteInputSchema.parse(valid);
    const b = tasteInputSchema.parse({ ...valid, topArtists: [...valid.topArtists].reverse() });
    expect(a.exactKey).toBeTruthy();
    expect(a.exactKey).toBe(b.exactKey);
  });

  it("rejects four artists", () => {
    expect(
      tasteInputSchema.safeParse({ ...valid, topArtists: valid.topArtists.slice(0, 4) }).success,
    ).toBe(false);
  });

  it("rejects the same artist twice, even spelled differently", () => {
    const r = tasteInputSchema.safeParse({
      ...valid,
      topArtists: ["Spacey Jane", "Ares", "Siamese", "Maja Francis", "SpaceyJane"],
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues.some((i) => i.code === "custom")).toBe(true);
  });

  it("rejects a song without artists", () => {
    const songs = valid.songs.map((s, i) => (i === 2 ? { ...s, artists: [] } : s));
    expect(tasteInputSchema.safeParse({ ...valid, songs }).success).toBe(false);
  });

  it("rejects an unknown preference", () => {
    expect(tasteInputSchema.safeParse({ ...valid, want: "all" }).success).toBe(false);
  });
});

describe("draftToInput", () => {
  it("splits comma-separated song artists and trims", () => {
    const d = emptyDraft();
    d.songs[0] = { title: " Happy Ending ", artists: "Jelly Crystal,  Alice Boman ," };
    expect(draftToInput(d).songs[0]).toEqual({
      title: "Happy Ending",
      artists: ["Jelly Crystal", "Alice Boman"],
    });
  });
});
