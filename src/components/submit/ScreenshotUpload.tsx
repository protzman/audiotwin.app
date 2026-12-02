import { useEffect, useRef, useState } from "react";
import { ImagePlus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { track } from "@/lib/firebase";
import type { OcrResult } from "@/lib/match/schema";
import { runOcr } from "@/lib/ocr/ocr";

export type ScreenshotUploadProps = {
  /** previewUrls are owned by the caller (revoke when done). */
  onResult: (r: OcrResult, previewUrls: string[]) => void;
  onManual: () => void;
};

const MAX_FILES = 3;

export default function ScreenshotUpload({ onResult, onManual }: ScreenshotUploadProps) {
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
    const images = chosen.filter((f) => f.type.startsWith("image/")).slice(0, MAX_FILES);
    if (!images.length) {
      setError("Choose screenshots of your Audio Twin slides.");
      return;
    }
    track("upload_screenshot", { count: images.length });
    setFiles(images);
    setRunning(true);
    setError(null);
    setProgress(0);
    try {
      const result = await runOcr(images, (p) => mounted.current && setProgress(p));
      if (!mounted.current) return;
      const found = Object.keys(result.fields).length;
      track("ocr_done", { fields: found });
      if (!found) {
        setError(
          "We couldn't read that screenshot. If it isn't in English, type the details in instead — your match will still work.",
        );
        return;
      }
      onResult(
        result,
        images.map((f) => URL.createObjectURL(f)),
      );
    } catch (e) {
      console.error(e);
      if (mounted.current) setError("We couldn't read these images. Try again or type it in.");
    } finally {
      if (mounted.current) setRunning(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-lg border border-lime-300/30 bg-zinc-950/90 text-white shadow-xl shadow-lime-300/5 backdrop-blur">
      <CardContent className="space-y-5">
        <div>
          <h2 className="text-xl font-bold">Add your Audio Twin screenshots</h2>
          <ol className="mt-3 space-y-1.5 text-sm text-zinc-300">
            <li>
              <span className="font-mono text-lime-300">1</span> "Your audio twin is close to…"
            </li>
            <li>
              <span className="font-mono text-lime-300">2</span> "How you're connected"
            </li>
          </ol>
          <p className="mt-2 text-xs text-zinc-400">Select both at once (up to {MAX_FILES}).</p>
          <p className="mt-2 text-xs text-zinc-400">
            🌍 <span className="font-semibold text-zinc-300">AudioTwin is going global.</span> We're
            teaching it to read Wrapped in every language. Until then, screenshot scanning works
            best in English — if yours is in another language, just tap "Type it in instead." Your
            match works exactly the same.
          </p>
        </div>

        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          aria-label="Choose Audio Twin screenshots"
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
          className="flex h-auto min-h-40 w-full flex-col gap-3 border-2 border-dashed border-lime-300/60 bg-zinc-900 p-6 whitespace-normal text-lime-200 hover:bg-lime-300/10 hover:text-lime-100"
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
            {files.length ? "Choose different screenshots" : "Tap to choose screenshots"}
          </span>
          <span className="text-sm text-zinc-400">or drop them here</span>
        </Button>

        {running && (
          <div role="status" className="space-y-2">
            <p className="text-sm text-lime-200">
              Reading {files.length} screenshot{files.length > 1 ? "s" : ""} on your device…{" "}
              {Math.round(progress * 100)}%
            </p>
            <progress
              aria-label="Reading screenshots"
              value={progress}
              max={1}
              className="h-3 w-full accent-lime-300"
            />
            <p className="text-xs text-zinc-500">
              First time takes a little longer while the reader downloads.
            </p>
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
                Try again
              </Button>
            )}
          </div>
        )}

        <p className="flex items-start gap-2 text-xs leading-relaxed text-zinc-400">
          <ShieldCheck className="size-4 shrink-0 text-lime-300" aria-hidden="true" />
          Your screenshots are read on your phone and never uploaded.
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
