import type { OcrResult } from "@/lib/match/schema";
import { preprocessImage } from "./preprocess";
import { parseWrappedText } from "./parseWrapped";

export async function runOcr(file: Blob, onProgress?: (p: number) => void): Promise<OcrResult> {
  onProgress?.(0);
  const canvas = await preprocessImage(file);
  const { createWorker } = await import("tesseract.js");
  let progress = 0;
  const worker = await createWorker("eng", 1, {
    workerPath: "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js",
    corePath: "https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0",
    langPath: "https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int",
    logger: ({ status, progress: value }) => {
      if (!Number.isFinite(value)) return;
      const mapped = status === "recognizing text" ? 0.2 + value * 0.8 : value * 0.2;
      progress = Math.max(progress, Math.min(1, Math.max(0, mapped)));
      onProgress?.(progress);
    },
  });
  try {
    const { data } = await worker.recognize(canvas);
    onProgress?.(1);
    return parseWrappedText(data.text);
  } finally {
    await worker.terminate();
  }
}
