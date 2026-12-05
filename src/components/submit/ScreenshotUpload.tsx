import { useEffect, useRef, useState } from "react";
import { ImagePlus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { track } from "@/lib/analytics";
import type { OcrResult } from "@/lib/match/schema";
import { runOcr } from "@/lib/ocr/ocr";
import { t } from "@/lib/i18n";

/** How to read the chosen images, and how many fields were found (0 = unreadable). */
export type ScreenshotReader<T> = {
  read: (files: Blob[], onProgress: (p: number) => void) => Promise<T>;
  found: (result: T) => number;
};

type Copy = Pick<
  typeof t.upload,
  "title" | "slide1" | "slide2" | "languages" | "chooseLabel" | "notImages"
> & { slide3?: string; slide4?: string };

export type ScreenshotUploadProps<T> = {
  /** previewUrls are owned by the caller (revoke when done). */
  onResult: (r: T, previewUrls: string[]) => void;
  onManual: () => void;
  /** Defaults to the Audio Twin slides reader. */
  reader?: ScreenshotReader<T>;
  /** Overrides for the instructions; defaults to the Audio Twin slides. */
  copy?: Partial<Copy>;
  /** How many screenshots one upload reads. */
  maxFiles?: number;
};

const twinReader: ScreenshotReader<OcrResult> = {
  read: runOcr,
  found: (r) => Object.keys(r.fields).length,
};

export default function ScreenshotUpload<T = OcrResult>({
  onResult,
  onManual,
  reader = twinReader as unknown as ScreenshotReader<T>,
  copy: overrides,
  maxFiles = 3,
}: ScreenshotUploadProps<T>) {
  const copy: Copy = { ...t.upload, ...overrides };
  const input = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  const [files, setFiles] = useState<File[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function read(chosen: File[]) {
    const images = chosen.filter((f) => f.type.startsWith("image/")).slice(0, maxFiles);
    if (!images.length) {
      setError(copy.notImages);
      return;
    }
    track("upload_screenshot", { count: images.length });
    setFiles(images);
    setRunning(true);
    setError(null);
    setProgress(0);
    try {
      const result = await reader.read(images, (p) => mounted.current && setProgress(p));
      if (!mounted.current) return;
      const found = reader.found(result);
      track("ocr_done", { fields: found });
      if (!found) {
        setError(t.upload.unreadable);
        return;
      }
      onResult(
        result,
        images.map((f) => URL.createObjectURL(f)),
      );
    } catch (e) {
      console.error(e);
      if (mounted.current) setError(t.upload.failed);
    } finally {
      if (mounted.current) setRunning(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-lg border border-lime-300/30 bg-zinc-950/40 text-white shadow-xl shadow-lime-300/5 backdrop-blur-xl">
      <CardContent className="space-y-5">
        <div>
          <h2 className="text-xl font-bold">{copy.title}</h2>
          <ol className="mt-3 space-y-3 text-sm text-zinc-300">
            {[copy.slide1, copy.slide2, copy.slide3, copy.slide4]
              .filter((slide): slide is string => !!slide)
              .map((slide, i) => (
                <li key={i}>
                  <span className="font-mono text-lime-300">{i + 1}.</span> {slide}
                </li>
              ))}
          </ol>
          <p className="mt-2 text-sm text-zinc-400">{copy.languages}</p>
        </div>

        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          aria-label={copy.chooseLabel}
          className="sr-only"
          disabled={running}
          onChange={(event) => {
            const chosen = [...(event.target.files ?? [])];
            event.target.value = "";
            if (chosen.length) void read(chosen);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={running}
          className="flex h-auto min-h-40 w-full flex-col gap-3 border-2 border-dashed border-lime-300/60 bg-lime-300/5 p-6 whitespace-normal text-lime-200 hover:bg-lime-300/10 hover:text-lime-100"
          onClick={() => input.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const chosen = [...event.dataTransfer.files];
            if (chosen.length) void read(chosen);
          }}
        >
          <ImagePlus className="size-9" aria-hidden="true" />
          <span className="text-base font-semibold">
            {files.length ? t.upload.tapAgain : t.upload.tap}
          </span>
        </Button>

        {running && (
          <div role="status" className="space-y-2">
            <p className="text-sm text-lime-200">
              {t.upload.reading(files.length, Math.round(progress * 100))}
            </p>
            <Progress
              aria-label={t.upload.readingLabel}
              value={Math.round(progress * 100)}
              className="h-3"
            />
            <p className="text-xs text-zinc-500">{t.upload.firstTime}</p>
          </div>
        )}

        {error && (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-rose-300">
              {error}
            </p>
            {files.length > 0 && (
              <Button
                type="button"
                variant="outline"
                className="min-h-12 w-full"
                disabled={running}
                onClick={() => void read(files)}
              >
                {t.common.tryAgain}
              </Button>
            )}
          </div>
        )}

        <p className="flex items-start gap-2 text-sm leading-relaxed text-zinc-400">
          <ShieldCheck className="size-4 shrink-0 text-lime-300" aria-hidden="true" />
          {t.upload.private}
        </p>
        <Button
          type="button"
          variant="ghost"
          className="min-h-12 w-full text-zinc-300"
          onClick={onManual}
        >
          {t.upload.manual}
        </Button>
      </CardContent>
    </Card>
  );
}
