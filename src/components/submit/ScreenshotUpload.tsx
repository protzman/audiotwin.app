import { useEffect, useRef, useState } from "react";
import { ImagePlus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { track } from "@/lib/firebase";
import type { OcrResult } from "@/lib/match/schema";
import { runOcr } from "@/lib/ocr/ocr";

export type ScreenshotUploadProps = {
  onResult: (r: OcrResult, previewUrl: string) => void;
  onManual: () => void;
};

export default function ScreenshotUpload({ onResult, onManual }: ScreenshotUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  const busy = useRef(false);
  const preview = useRef<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (preview.current) URL.revokeObjectURL(preview.current);
    };
  }, []);

  async function readImage(chosen: File, retry = false) {
    if (busy.current) return;
    if (!retry) track("upload_screenshot");
    if (!chosen.type.startsWith("image/")) {
      setError("Choose an image of your Audio Twin slide.");
      return;
    }
    busy.current = true;
    setRunning(true);
    setError(null);
    setProgress(0);
    setFile(chosen);
    if (preview.current) URL.revokeObjectURL(preview.current);
    const url = URL.createObjectURL(chosen);
    preview.current = url;
    setPreviewUrl(url);
    try {
      const result = await runOcr(chosen, (value) => {
        if (mounted.current) setProgress(value);
      });
      if (!mounted.current) return;
      track("ocr_done", { fields: Object.keys(result.fields).length });
      if (Object.keys(result.fields).length === 0) {
        setError("We couldn’t read any fields. Try a clearer screenshot or type them in.");
        return;
      }
      // The recipient owns this URL so it remains valid if this step unmounts.
      onResult(result, URL.createObjectURL(chosen));
    } catch {
      if (mounted.current)
        setError("We couldn’t read this image. Try again or type it in instead.");
    } finally {
      busy.current = false;
      if (mounted.current) setRunning(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-lg border border-lime-300/30 bg-zinc-950 text-white shadow-xl shadow-lime-300/5">
      <CardContent className="space-y-5">
        <div>
          <p className="mb-2 font-mono text-xs tracking-widest text-lime-300 uppercase">
            Find your frequency
          </p>
          <h2 className="text-2xl font-bold">Your Audio Twin starts here</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Choose your Wrapped Audio Twin screenshot. You can review everything we read.
          </p>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          aria-label="Choose Audio Twin screenshot"
          className="sr-only"
          disabled={running}
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (chosen) void readImage(chosen);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={running}
          className="flex h-auto min-h-48 w-full flex-col gap-3 border-2 border-dashed border-lime-300/60 bg-zinc-900 p-6 whitespace-normal text-lime-200 hover:bg-lime-300/10 hover:text-lime-100"
          onClick={() => input.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const chosen = event.dataTransfer.files[0];
            if (chosen) void readImage(chosen);
          }}
        >
          <ImagePlus className="size-9" aria-hidden="true" />
          <span className="text-base font-semibold">
            {previewUrl ? "Choose another screenshot" : "Tap to choose a screenshot"}
          </span>
          <span className="text-sm text-zinc-400">or drop an image here</span>
        </Button>
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Your selected Audio Twin screenshot"
            className="mx-auto max-h-80 rounded-lg object-contain"
          />
        )}
        {running && (
          <div role="status" className="space-y-2">
            <p className="text-sm text-lime-200">
              Reading on your device… {Math.round(progress * 100)}%
            </p>
            <progress
              aria-label="Reading screenshot"
              value={progress}
              max={1}
              className="h-3 w-full accent-lime-300"
            />
          </div>
        )}
        {error && (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-rose-300">
              {error}
            </p>
            {file && (
              <Button
                type="button"
                variant="outline"
                className="min-h-12 w-full"
                disabled={running}
                onClick={() => void readImage(file, true)}
              >
                Try again
              </Button>
            )}
          </div>
        )}
        <p className="flex items-start gap-2 text-xs leading-relaxed text-zinc-400">
          <ShieldCheck className="size-4 shrink-0 text-lime-300" aria-hidden="true" />
          Your screenshot is read on your phone and never uploaded.
        </p>
        <Button
          type="button"
          variant="ghost"
          className="min-h-12 w-full text-zinc-300"
          onClick={onManual}
        >
          Type it in instead
        </Button>
      </CardContent>
    </Card>
  );
}
