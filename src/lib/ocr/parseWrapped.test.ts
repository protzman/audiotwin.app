import { describe, it, expect } from "vite-plus/test";
import classic from "./__fixtures__/classic.txt?raw";
import wrapped from "./__fixtures__/wrapped.txt?raw";
import caps from "./__fixtures__/caps.txt?raw";
import fallback from "./__fixtures__/fallback.txt?raw";
import curly from "./__fixtures__/curly.txt?raw";
import sparse from "./__fixtures__/sparse.txt?raw";
import { parseWrappedText } from "./parseWrapped";
import { preprocessPixels } from "./preprocess";

describe("parseWrappedText", () => {
  it.each([
    [classic, "Taylor Swift", "Bad Bunny", 20, "Pop", "London, UK", "libra", 2017],
    [
      wrapped,
      "Tyler, the Creator",
      "Chappell Roan",
      30,
      "Alternative R&B",
      "Montréal, Canada",
      "pisces",
      2012,
    ],
    [caps, "ABBA", "CHARLI XCX", 40, "DANCE POP", "BERLIN, GERMANY", "gemini", 2006],
    [fallback, "SZA", "Frank Ocean", 20, "Neo Soul", "São Paulo, Brazil", "virgo", 2020],
    [curly, "Guns N' Roses", "Beyoncé", 50, "Rock", "Cape Town, South Africa", "aries", 2009],
    [sparse, "Fred again", "The xx", 10, "UK Garage", "Tokyo, Japan", "aquarius", 2026],
  ] as const)(
    "reads noisy fixture %#",
    (raw, artistA, artistB, listeningDecade, topGenre, twinCityText, starSign, joinYear) => {
      const result = parseWrappedText(raw);
      expect(result.fields).toEqual({
        artistA,
        artistB,
        listeningDecade,
        topGenre,
        twinCityText,
        starSign,
        joinYear,
      });
      expect(result.rawText).toBe(raw);
      expect(Object.keys(result.confidence)).toHaveLength(7);
      for (const confidence of Object.values(result.confidence))
        expect(confidence).toBeGreaterThanOrEqual(0.5);
    },
  );
  it("distinguishes primary and fallback confidence", () => {
    expect(parseWrappedText(classic).confidence.artistA).toBe(0.9);
    expect(parseWrappedText(fallback).confidence.artistA).toBe(0.5);
    expect(parseWrappedText(fallback).confidence.starSign).toBe(0.5);
  });
  it("ignores unrelated words and out-of-range years", () => {
    expect(parseWrappedText("Leo likes pop. From Paris to Rome. Since 2027").fields).toEqual({});
    expect(parseWrappedText("Joined in 2005").fields).toEqual({});
    expect(parseWrappedText("").fields).toEqual({});
  });
  it("accepts line breaks inside contextual phrases", () => {
    expect(
      parseWrappedText(
        "Your listening\nage is 60s\nStar\nsign is Taurus\nYour audio\ntwin is in Oslo.",
      ).fields,
    ).toEqual({ listeningDecade: 60, starSign: "taurus", twinCityText: "Oslo" });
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
