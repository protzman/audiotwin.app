import { useEffect, useState } from "react";
import { Download, Link2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { SITE_URL, drawPoster, shareText, type PosterInput } from "@/lib/sharePoster";
import { t } from "@/lib/i18n";

const FILE_NAME = "my-audio-twin.png";

/**
 * "Tell your friends": a bottom drawer whose main button opens the phone's own share sheet
 * (Android and iPhone) with an invite link, so friends find their own twins. With a `poster`
 * (a waiting card), a smaller "missing poster" to post to a story sits below it. Browsers
 * without a share sheet get Copy link / Save poster.
 */
export default function ShareDrawer({
  open,
  onOpenChange,
  poster,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poster?: PosterInput;
}) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const { twinCity, twinCountry, artistA, artistB, listeningDecade } = poster ?? {};

  // Draw ahead of time: the share call must happen straight from the tap, or Safari refuses it.
  useEffect(() => {
    if (!open || !twinCity || !twinCountry || !artistA || !artistB || !listeningDecade) return;
    let url: string | undefined;
    let live = true;
    void drawPoster({ twinCity, twinCountry, artistA, artistB, listeningDecade })
      .then((blob) => {
        if (!live) return;
        url = URL.createObjectURL(blob);
        setFile(new File([blob], FILE_NAME, { type: "image/png" }));
        setPreview(url);
      })
      .catch(() => {});
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, twinCity, twinCountry, artistA, artistB, listeningDecade]);

  const posterText = poster ? shareText(poster) : "";
  const canShareFile = !!file && !!navigator.canShare?.({ files: [file] });
  const canShare = typeof navigator.share === "function";

  /** Opens the phone's share sheet; false if it couldn't (not just cancelled). */
  const share = async (data: ShareData, method: string) => {
    try {
      await navigator.share(data);
      track("share", { method });
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error(t.share.shareFailed);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${t.share.invite} ${SITE_URL}`);
      toast.success(t.share.copied);
      track("share", { method: "invite_copy" });
    } catch {
      toast.error(t.share.copyFailed);
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-w-lg">
        <DrawerHeader>
          <DrawerTitle className="text-xl font-black">{t.share.title}</DrawerTitle>
          <DrawerDescription>{t.share.body}</DrawerDescription>
        </DrawerHeader>
        <div
          className={cn("grid gap-2 px-4", !poster && "pb-[max(1rem,env(safe-area-inset-bottom))]")}
        >
          {canShare && (
            <Button
              size="lg"
              className="h-12 rounded-full font-bold"
              onClick={() => share({ text: t.share.invite, url: SITE_URL }, "invite_native")}
            >
              <Share2 /> {t.share.native}
            </Button>
          )}
          <Button
            variant={canShare ? "ghost" : "default"}
            size={canShare ? "default" : "lg"}
            className={canShare ? "rounded-full" : "h-12 rounded-full font-bold"}
            onClick={copy}
          >
            <Link2 /> {t.share.copy}
          </Button>
        </div>

        {poster && (
          <div className="mx-4 mt-4 flex items-center gap-4 border-t border-white/10 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {preview ? (
              <img
                src={preview}
                alt={t.share.posterAlt}
                className="h-28 rounded-lg ring-1 ring-white/10"
              />
            ) : (
              <div className="aspect-[4/5] h-28 animate-pulse rounded-lg bg-white/5" />
            )}
            <div className="grid flex-1 gap-2">
              <p className="text-sm text-muted-foreground">{t.share.posterPitch}</p>
              {canShareFile ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-fit rounded-full"
                  onClick={() => share({ files: [file], text: posterText }, "poster_native")}
                >
                  <Share2 /> {t.share.sharePoster}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-fit rounded-full"
                  disabled={!preview}
                  nativeButton={false}
                  render={
                    <a
                      href={preview}
                      download={FILE_NAME}
                      onClick={() => track("share", { method: "poster_download" })}
                    />
                  }
                >
                  <Download /> {t.share.savePoster}
                </Button>
              )}
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
