import { describe, expect, it } from "vite-plus/test";
import artistsSlide from "./__fixtures__/real-top-artists.txt?raw";
import songsSlide from "./__fixtures__/real-top-songs.txt?raw";
import twinSlide from "./__fixtures__/real-twin.txt?raw";
import connectedSlide from "./__fixtures__/real-connected.txt?raw";
import { onboardingFound, parseOnboardingTexts } from "./onboarding";

describe("parseOnboardingTexts", () => {
  it("reads all four slides in one upload, in any order", () => {
    const r = parseOnboardingTexts([songsSlide, twinSlide, artistsSlide, connectedSlide]);
    expect(r.twin.fields).toMatchObject({
      artistA: "oskar med k",
      artistB: "Groundation",
      listeningDecade: 20,
      twinCityText: "Ghent, Belgium",
      twin: { age: 34, starSign: "capricorn" },
    });
    expect(r.top.artists).toEqual([
      "Sarah Klang",
      "Ares",
      "Siamese",
      "Maja Francis",
      "Spacey Jane",
    ]);
    expect(r.top.songs?.map((s) => s.title)).toEqual([
      "Foreveris Not That Long",
      "Chemistry",
      "Cherry Blossom",
      "Happy Ending",
      "Predator",
    ]);
  });

  it("never reads top lists from the Audio Twin slides", () => {
    const r = parseOnboardingTexts([twinSlide, connectedSlide]);
    expect(r.top.artists ?? []).toEqual([]);
    expect(r.top.songs ?? []).toEqual([]);
  });

  it("works with only the taste slides", () => {
    const r = parseOnboardingTexts([artistsSlide, songsSlide]);
    expect(r.twin.fields).toEqual({});
    expect(onboardingFound(r)).toBe(10);
  });
});
