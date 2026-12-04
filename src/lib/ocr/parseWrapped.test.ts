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

// Spanish and German: no real screenshots yet, so these are plausible wordings, not Spotify's
// confirmed text. Replace them with real Tesseract output (as fixtures) once someone sends some.
describe("parseWrappedText — Spanish (assumed wording)", () => {
  it("reads the twin profile slide", () => {
    const r = parseWrappedText(
      "Tu Audio Twin está cerca de\nGante, Bélgica\nEdad 34   Signo Capricornio\nSuele escuchar Por la tarde   Se unió a Spotify octubre de 2024",
    );
    expect(r.fields.twinCityText).toBe("Gante, Bélgica");
    expect(r.fields.twin).toEqual({
      age: 34,
      starSign: "capricorn",
      listens: "Tarde",
      joined: "Octubre 2024",
    });
  });
  it("reads the connected slide", () => {
    const r = parseWrappedText(
      "Ustedes dos pasan de Bad Bunny a Karol G sin perder el ritmo. Sus edades de escucha están en los 20. Y comparten Reggaetón como género principal.",
    );
    expect(r.fields).toMatchObject({
      artistA: "Bad Bunny",
      artistB: "Karol G",
      listeningDecade: 20,
      topGenre: "Reggaetón",
    });
  });
  it("reads a sign without its accent (OCR often drops them)", () => {
    expect(parseWrappedText("Signo Geminis").fields.twin?.starSign).toBe("gemini");
  });
});

describe("parseWrappedText — German (assumed wording)", () => {
  it("reads the twin profile slide", () => {
    const r = parseWrappedText(
      "Dein Audio Twin ist in der Nähe von\nWien, Österreich\nAlter 27   Sternzeichen Löwe\nHört meistens Abends   Bei Spotify seit März 2019",
    );
    expect(r.fields.twinCityText).toBe("Wien, Österreich");
    expect(r.fields.twin).toEqual({
      age: 27,
      starSign: "leo",
      listens: "Abends",
      joined: "März 2019",
    });
  });
  it("reads the connected slide", () => {
    const r = parseWrappedText(
      "Ihr springt von Rammstein zu Helene Fischer, ohne aus dem Takt zu kommen. Euer Höralter liegt in den 30ern.",
    );
    expect(r.fields).toMatchObject({
      artistA: "Rammstein",
      artistB: "Helene Fischer",
      listeningDecade: 30,
    });
  });
  it("doesn't take everyday words for star signs without the label", () => {
    expect(parseWrappedText("Krebs Stier Waage").fields.twin).toBeUndefined();
  });
  it("doesn't read 'Höralter' as the twin's age", () => {
    expect(parseWrappedText("Höralter 20er").fields.twin).toBeUndefined();
  });
  it("doesn't take numbers for artists", () => {
    expect(parseWrappedText("zwischen 20 und 29.").fields.artistA).toBeUndefined();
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

describe("parseWrappedText — listening age in the 100s", () => {
  it("reads 100s (Spotify's listening age can be 100)", () => {
    const r = parseWrappedText(
      "Your listening ages are both in the 100s. And you share Jazz as a top genre.",
    );
    expect(r.fields.listeningDecade).toBe(100);
  });
  it("still reads one-digit decades", () => {
    expect(
      parseWrappedText("Your listening ages are both in the 20s.").fields.listeningDecade,
    ).toBe(20);
    expect(parseWrappedText("You are both in the 90s.").fields.listeningDecade).toBe(90);
  });
  it("reads the German 100er", () => {
    expect(parseWrappedText("Euer Hör-Alter: beide in den 100ern").fields.listeningDecade).toBe(
      100,
    );
  });
});
