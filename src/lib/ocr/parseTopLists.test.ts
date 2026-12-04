import { describe, expect, it } from "vite-plus/test";
import artistsSlide from "./__fixtures__/real-top-artists.txt?raw";
import songsSlide from "./__fixtures__/real-top-songs.txt?raw";
import { mergeTopLists, parseTopListsText } from "./parseTopLists";

describe("parseTopListsText", () => {
  it("reads the numbered list on a real Top artists story export", () => {
    expect(parseTopListsText(artistsSlide)).toEqual({
      artists: ["Sarah Klang", "Ares", "Siamese", "Maja Francis", "Spacey Jane"],
    });
  });

  it("reads titles and artists on a real Top songs screenshot, dropping album-art junk", () => {
    expect(parseTopListsText(songsSlide).songs).toEqual([
      { title: "Foreveris Not That Long", artists: ["Jelly Crystal", "Nicole Sabouné"] },
      { title: "Chemistry", artists: ["Siamese"] },
      { title: "Cherry Blossom", artists: ["Empire Of The Sun"] },
      { title: "Happy Ending", artists: ["Jelly Crystal", "Alice Boman"] },
      { title: "Predator", artists: ["Siamese"] },
    ]);
  });

  it("detects the slide by structure, not heading language", () => {
    const de =
      "Meine Top-Künstler:innen\n1 Annenmaykantereit\n2 Provinz\n3 Kraftklub\n4 Giant Rooks\n5 Faber";
    expect(parseTopListsText(de).artists).toHaveLength(5);
  });

  it("splits commas and feat., but keeps & and known comma names whole", () => {
    const r = parseTopListsText(
      "Tus canciones top\nDespechá\nRosalía feat. Bad Bunny\nThe Boxer\nSimon & Garfunkel\n" +
        "EARFQUAKE\nTyler, The Creator, Playboi Carti",
    );
    expect(r.songs).toEqual([
      { title: "Despechá", artists: ["Rosalía", "Bad Bunny"] },
      { title: "The Boxer", artists: ["Simon & Garfunkel"] },
      { title: "EARFQUAKE", artists: ["Tyler, The Creator", "Playboi Carti"] },
    ]);
  });

  it("ignores the now-playing pill and phone chrome", () => {
    const r = parseTopListsText(
      "1:15 $ WN\nChemistry • Siamese\nYour top songs\nChemistry\nSiamese\nNext\nShare this story",
    );
    expect(r.songs).toEqual([{ title: "Chemistry", artists: ["Siamese"] }]);
  });

  it("merges both slides in any order", () => {
    const m = mergeTopLists([parseTopListsText(songsSlide), parseTopListsText(artistsSlide)]);
    expect(m.artists).toHaveLength(5);
    expect(m.songs).toHaveLength(5);
  });
});
