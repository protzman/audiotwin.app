import type { OcrResult } from "@/lib/match/schema";
import { preprocessImage } from "./preprocess";
import { mergeOcr, parseWrappedText } from "./parseWrapped";
import { locale, type Locale } from "@/lib/i18n";

/**
 * Tesseract models to load: English always (plenty of people keep Spotify in English), plus the
 * visitor's language, so a Spanish or German Wrapped reads with its accents (ñ, ü, ß).
 */
const OCR_LANGS: Record<Locale, string> = { en: "eng", es: "eng+spa", de: "eng+deu" };

/** Read one or more Audio Twin screenshots on-device and merge the parsed fields. */
export async function runOcr(files: Blob[], onProgress?: (p: number) => void): Promise<OcrResult> {
  return mergeOcr((await readTexts(files, onProgress)).map(parseWrappedText));
}

/** Read screenshots on-device with a single Tesseract worker; one raw text per file. */
export async function readTexts(
  files: Blob[],
  onProgress?: (p: number) => void,
): Promise<string[]> {
  onProgress?.(0);
  let current = 0;
  const { createWorker } = await import("tesseract.js");
  let progress = 0;
  const worker = await createWorker(OCR_LANGS[locale], 1, {
    workerPath: "https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js",
    corePath: "https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0",
    // No langPath: Tesseract then fetches each language from its own jsDelivr package
    // (@tesseract.js-data/<lang>/4.0.0_best_int), the same files the pinned eng path served.
    logger: ({ status, progress: value }) => {
      if (!Number.isFinite(value)) return;
      const step = status === "recognizing text" ? 0.2 + value * 0.8 : value * 0.2;
      const mapped = (current + step) / files.length;
      progress = Math.max(progress, Math.min(1, Math.max(0, mapped)));
      onProgress?.(progress);
    },
  });
  try {
    const texts: string[] = [];
    for (const [i, file] of files.entries()) {
      current = i;
      const canvas = await preprocessImage(file);
      const { data } = await worker.recognize(canvas);
      texts.push(data.text);
    }
    onProgress?.(1);
    return texts;
  } finally {
    await worker.terminate();
  }
}
