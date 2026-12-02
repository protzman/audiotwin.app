import { describe, it, expect } from "vite-plus/test";
import connected from "./__fixtures__/real-connected.txt?raw";
import twinSlide from "./__fixtures__/real-twin.txt?raw";
import { mergeOcr, parseWrappedText } from "./parseWrapped";
import { preprocessPixels } from "./preprocess";

// Fixtures are real Tesseract output from Spotify Wrapped 2026 screenshots.

describe("parseWrappedText — 'How you're connected' slide", () => {
  const r = parseWrappedText(connected);
  it("reads the artist hop, decade and genre", () => {
    expect(r.fields).toMatchObject({
      artistA: "oskar med k",
      artistB: "Groundation",
      listeningDecade: 20,
      topGenre: "EDM",
    });
  });
  it("does not invent twin facts from the status bar", () => {
    expect(r.fields.twin).toBeUndefined();
    expect(r.fields.twinCityText).toBeUndefined();
  });
});

describe("parseWrappedText — twin profile slide", () => {
  const r = parseWrappedText(twinSlide);
  it("reads the twin's place even when OCR merges words ('twinis')", () => {
    expect(r.fields.twinCityText).toBe("Ghent, Belgium");
  });
  it("reads the twin's age, sign, listening time and join date", () => {
    expect(r.fields.twin).toEqual({
      age: 34,
      starSign: "capricorn",
      listens: "Afternoon",
      joined: "October 2024",
    });
  });
  it("finds none of the shared fields", () => {
    expect(r.fields.artistA).toBeUndefined();
    expect(r.fields.listeningDecade).toBeUndefined();
  });
});

describe("parseWrappedText — variants", () => {
  it.each([
    ["You two go from The Weeknd to Beyoncé without missing a beat.", "The Weeknd", "Beyoncé"],
    ["YOU TWO HOP FROM SZA TO FRANK OCEAN WITHOUT MISSING A BEAT", "SZA", "FRANK OCEAN"],
    [
      "You two hop from Tyler, The Creator to\nKendrick Lamar without\nmissing a beat.",
      "Tyler, The Creator",
      "Kendrick Lamar",
    ],
  ])("artists in %j", (text, a, b) => {
    expect(parseWrappedText(text).fields).toMatchObject({ artistA: a, artistB: b });
  });

  it("reads a place on the same line as 'close to'", () => {
    expect(
      parseWrappedText("Your audio twin is close to São Paulo, Brazil").fields.twinCityText,
    ).toBe("São Paulo, Brazil");
  });

  it("never throws on garbage", () => {
    expect(() => parseWrappedText("")).not.toThrow();
    expect(parseWrappedText("@@@ 12:00 ||| ©").fields).toEqual({});
  });
});

describe("mergeOcr", () => {
  it("combines both slides into one complete card", () => {
    const merged = mergeOcr([parseWrappedText(twinSlide), parseWrappedText(connected)]);
    expect(merged.fields).toMatchObject({
      artistA: "oskar med k",
      artistB: "Groundation",
      listeningDecade: 20,
      topGenre: "EDM",
      twinCityText: "Ghent, Belgium",
      twin: { age: 34, starSign: "capricorn" },
    });
  });
});

describe("preprocessPixels", () => {
  it("inverts mostly dark images and preserves the input", () => {
    const pixels = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255]);
    expect([...preprocessPixels(pixels)]).toEqual([
      255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255,
    ]);
    expect(pixels[0]).toBe(0);
  });
  it("keeps bright backgrounds light and boosts contrast", () => {
    expect([
      ...preprocessPixels(new Uint8ClampedArray([100, 100, 100, 255, 200, 200, 200, 255])),
    ]).toEqual([83, 83, 83, 255, 243, 243, 243, 255]);
  });
  it("composites transparency on white and produces grayscale", () => {
    expect([...preprocessPixels(new Uint8ClampedArray([0, 0, 0, 0]))]).toEqual([
      255, 255, 255, 255,
    ]);
    const result = preprocessPixels(new Uint8ClampedArray([255, 120, 40, 255]));
    expect(result[0]).toBe(result[1]);
    expect(result[1]).toBe(result[2]);
    expect(preprocessPixels(new Uint8ClampedArray())).toHaveLength(0);
  });
});
