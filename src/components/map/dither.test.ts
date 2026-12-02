import { describe, it, expect } from "vite-plus/test";
import { BAYER_8X8, ditherToTwoTone, greatCirclePoints } from "./dither";

const fg: [number, number, number] = [100, 240, 120];
const bg: [number, number, number] = [5, 7, 10];
const solid = (w: number, h: number, value: number, alpha = 255) =>
  new Uint8ClampedArray(Array.from({ length: w * h }, () => [value, value, value, alpha]).flat());

describe("ordered dither", () => {
  it("contains every Bayer rank exactly once", () => {
    expect(BAYER_8X8.flat().toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: 64 }, (_, i) => i),
    );
  });
  it("maps black, white and transparent white to the expected opaque tones", () => {
    expect([...ditherToTwoTone(solid(1, 1, 0), 1, 1, fg, bg, 1)]).toEqual([...bg, 255]);
    expect([...ditherToTwoTone(solid(1, 1, 255), 1, 1, fg, bg, 1)]).toEqual([...fg, 255]);
    expect([...ditherToTwoTone(solid(1, 1, 255, 0), 1, 1, fg, bg, 1)]).toEqual([...bg, 255]);
  });
  it("gives half coverage for middle gray without mutating the source", () => {
    const src = solid(8, 8, 128);
    const result = ditherToTwoTone(src, 8, 8, fg, bg, 1);
    expect(result.filter((_, i) => i % 4 === 0 && result[i] === fg[0])).toHaveLength(32);
    expect(src).toEqual(solid(8, 8, 128));
  });
  it("averages chunky pixels and fills partial edge blocks", () => {
    const result = ditherToTwoTone(solid(3, 3, 128), 3, 3, fg, bg, 2);
    expect([...result.slice(0, 8)]).toEqual([...fg, 255, ...fg, 255]);
    expect([...result.slice(8, 12)]).toEqual([...bg, 255]);
    expect(result.filter((_, i) => i % 4 === 3).every((a) => a === 255)).toBe(true);
    const mixed = solid(2, 1, 0);
    mixed.set([255, 255, 255, 255], 4);
    expect([...ditherToTwoTone(mixed, 2, 1, fg, bg, 2)]).toEqual([...fg, 255, ...fg, 255]);
  });
  it("rejects invalid buffers and block sizes and supports empty images", () => {
    expect(() => ditherToTwoTone(solid(1, 1, 0), 2, 1, fg, bg, 1)).toThrow(RangeError);
    expect(() => ditherToTwoTone(solid(1, 1, 0), 1, 1, fg, bg, 0)).toThrow(RangeError);
    expect(ditherToTwoTone(new Uint8ClampedArray(), 0, 0, fg, bg, 1)).toHaveLength(0);
  });
});

describe("great circle samples", () => {
  it("includes endpoints and follows the short route across the dateline", () => {
    const points = greatCirclePoints([170, 0], [-170, 0], 3);
    expect(points[0][0]).toBeCloseTo(170);
    expect(Math.abs(points[1][0])).toBeCloseTo(180);
    expect(points[2][0]).toBeCloseTo(-170);
  });
  it("bows north between Austin and Lisbon", () => {
    const points = greatCirclePoints([-97.74, 30.27], [-9.14, 38.72], 9);
    expect(points).toHaveLength(9);
    expect(points[4][1]).toBeGreaterThan(38.72);
  });
  it("handles empty, singleton and coincident routes", () => {
    expect(greatCirclePoints([0, 0], [1, 1], 0)).toEqual([]);
    expect(greatCirclePoints([0, 0], [1, 1], 1)).toEqual([[0, 0]]);
    expect(greatCirclePoints([0, 0], [0, 0], 3)).toEqual([
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    expect(() => greatCirclePoints([0, 0], [1, 1], 1.5)).toThrow(RangeError);
  });
});
