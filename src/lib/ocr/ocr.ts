import type { OcrResult } from "@/lib/match/schema";
import { preprocessImage } from "./preprocess";
import { mergeOcr, parseWrappedText } from "./parseWrapped";

/** Read one or more screenshots on-device with a single Tesseract worker and merge the results. */
export async function runOcr(files: Blob[], onProgress?: (p: number) => void): Promise<OcrResult> {
  onProgress?.(0);
  let current = 0;
  const { createWorker } = await import("tesseract.js");
  let progress = 0;
  const worker = await createWorker("eng", 1, {
    workerPath: "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js",
    corePath: "https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0",
    langPath: "https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int",
    logger: ({ status, progress: value }) => {
      if (!Number.isFinite(value)) return;
      const step = status === "recognizing text" ? 0.2 + value * 0.8 : value * 0.2;
      const mapped = (current + step) / files.length;
      progress = Math.max(progress, Math.min(1, Math.max(0, mapped)));
      onProgress?.(progress);
    },
  });
  try {
    const results: OcrResult[] = [];
    for (const [i, file] of files.entries()) {
      current = i;
      const canvas = await preprocessImage(file);
      const { data } = await worker.recognize(canvas);
      results.push(parseWrappedText(data.text));
    }
    onProgress?.(1);
    return mergeOcr(results);
  } finally {
    await worker.terminate();
  }
}
