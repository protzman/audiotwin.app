import { geoInterpolate } from "d3-geo";

export const BAYER_8X8 = [
  [0, 48, 12, 60, 3, 51, 15, 63],
  [32, 16, 44, 28, 35, 19, 47, 31],
  [8, 56, 4, 52, 11, 59, 7, 55],
  [40, 24, 36, 20, 43, 27, 39, 23],
  [2, 50, 14, 62, 1, 49, 13, 61],
  [34, 18, 46, 30, 33, 17, 45, 29],
  [10, 58, 6, 54, 9, 57, 5, 53],
  [42, 26, 38, 22, 41, 25, 37, 21],
] as const;

/** Average each pixel block, then compare its alpha-composited luminance to Bayer. */
export function ditherToTwoTone(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  fg: [number, number, number],
  bg: [number, number, number],
  pixelSize: number,
): Uint8ClampedArray {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 0 ||
    height < 0 ||
    src.length !== width * height * 4
  ) {
    throw new RangeError("Expected nonnegative integer dimensions and matching RGBA data");
  }
  if (!Number.isFinite(pixelSize) || pixelSize < 1)
    throw new RangeError("pixelSize must be at least 1");
  const size = Math.floor(pixelSize);
  const out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < height; y += size) {
    for (let x = 0; x < width; x += size) {
      const right = Math.min(x + size, width);
      const bottom = Math.min(y + size, height);
      let luminance = 0;
      for (let py = y; py < bottom; py++) {
        for (let px = x; px < right; px++) {
          const i = (py * width + px) * 4;
          luminance +=
            ((0.2126 * src[i] + 0.7152 * src[i + 1] + 0.0722 * src[i + 2]) * src[i + 3]) / 255;
        }
      }
      const threshold = (BAYER_8X8[(y / size) % 8][(x / size) % 8] + 0.5) / 64;
      const color = luminance / ((right - x) * (bottom - y) * 255) > threshold ? fg : bg;
      for (let py = y; py < bottom; py++) {
        for (let px = x; px < right; px++) {
          const i = (py * width + px) * 4;
          out.set(color, i);
          out[i + 3] = 255;
        }
      }
    }
  }
  return out;
}

/** n samples including both endpoints (one sample returns a). */
export function greatCirclePoints(
  a: [number, number],
  b: [number, number],
  n: number,
): [number, number][] {
  if (!Number.isInteger(n) || n < 0) throw new RangeError("n must be a nonnegative integer");
  const interpolate = geoInterpolate(a, b);
  return Array.from({ length: n }, (_, i) => interpolate(n === 1 ? 0 : i / (n - 1)));
}
