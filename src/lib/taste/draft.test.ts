import { describe, expect, it } from "vite-plus/test";
import { splitArtists } from "./draft";

describe("splitArtists", () => {
  it("splits song credits on commas", () => {
    expect(splitArtists("Jelly Crystal, Nicole Sabouné")).toEqual([
      "Jelly Crystal",
      "Nicole Sabouné",
    ]);
    expect(splitArtists(" , Siamese ,")).toEqual(["Siamese"]);
  });

  it("keeps artists whose name has a comma together", () => {
    expect(splitArtists("Tyler, The Creator, Kali Uchis")).toEqual([
      "Tyler, The Creator",
      "Kali Uchis",
    ]);
    expect(splitArtists("tyler,the creator")).toEqual(["tyler, the creator"]);
    expect(splitArtists("Crosby, Stills, Nash & Young")).toEqual(["Crosby, Stills, Nash & Young"]);
  });
});
