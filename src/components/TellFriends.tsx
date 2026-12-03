import { useState } from "react";
import { Share2 } from "lucide-react";
import ShareDrawer from "@/components/ShareDrawer";
import { Button } from "@/components/ui/button";
import type { PosterInput } from "@/lib/sharePoster";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/**
 * The full-width "Tell your friends" button and its share drawer. With a `poster` (a waiting
 * card), the drawer also offers the personalised missing poster. Pass `open`/`onOpenChange` to
 * control the drawer from outside (e.g. to open it by itself after locking in).
 */
export default function TellFriends({
  poster,
  open,
  onOpenChange,
  className,
}: {
  poster?: PosterInput;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const isOpen = open ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  return (
    <>
      <Button
        size="lg"
        className={cn("h-12 w-full rounded-full font-bold", className)}
        onClick={() => setOpen(true)}
      >
        <Share2 /> {t.share.button}
      </Button>
      <ShareDrawer open={isOpen} onOpenChange={setOpen} poster={poster} />
    </>
  );
}
