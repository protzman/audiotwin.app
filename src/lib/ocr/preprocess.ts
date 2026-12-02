/** Return enhanced grayscale RGBA pixels without modifying the input. */
export function preprocessPixels(pixels: Uint8ClampedArray): Uint8ClampedArray {
  const result = new Uint8ClampedArray(pixels);
  let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    total +=
      (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) * alpha +
      255 * (1 - alpha);
  }
  const invert = total / (pixels.length / 4) < 128;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    let luminance =
      (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) * alpha +
      255 * (1 - alpha);
    if (invert) luminance = 255 - luminance;
    const value = Math.max(0, Math.min(255, (luminance - 128) * 1.6 + 128));
    result[i] = result[i + 1] = result[i + 2] = value;
    result[i + 3] = 255;
  }
  return result;
}

export async function preprocessImage(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  try {
    const width = Math.min(1500, Math.max(1000, bitmap.width));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Image processing is unavailable in this browser.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = context.getImageData(0, 0, canvas.width, canvas.height);
    data.data.set(preprocessPixels(data.data));
    context.putImageData(data, 0, 0);
    return canvas;
  } finally {
    bitmap.close();
  }
}
