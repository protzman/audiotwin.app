import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fetchNotices, markNoticeSeen, type Notice } from "@/lib/notices";
import { t } from "@/lib/i18n";

/** Pops up unseen messages from the AudioTwin team, one at a time. Read-only: no replies. */
export default function Notices({ uid }: { uid: string }) {
  const [queue, setQueue] = useState<Notice[]>([]);

  useEffect(() => {
    let live = true;
    fetchNotices(uid)
      .then((n) => live && setQueue(n))
      .catch(() => {
        // Notices are a nice-to-have; never block the page on them.
      });
    return () => {
      live = false;
    };
  }, [uid]);

  const current = queue[0];
  const done = () => {
    if (current) void markNoticeSeen(uid, current.id).catch(() => {});
    setQueue((q) => q.slice(1));
  };

  return (
    <Dialog open={!!current} onOpenChange={(open) => !open && done()}>
      {current && (
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="size-4 text-primary" /> {t.notices.title}
            </DialogTitle>
            <DialogDescription>
              {current.createdAt.toLocaleDateString(undefined, { dateStyle: "medium" })}
            </DialogDescription>
          </DialogHeader>
          <p className="text-base whitespace-pre-line">{current.body}</p>
          <DialogFooter>
            <Button onClick={done}>{t.notices.gotIt}</Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
