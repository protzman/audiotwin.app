import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** A small lime dot for a chat with messages I haven't read. */
export default function UnreadDot({ className }: { className?: string }) {
  return (
    <span className={cn("inline-block size-2.5 shrink-0 rounded-full bg-lime-300", className)}>
      <span className="sr-only">{t.chat.unread}</span>
    </span>
  );
}
