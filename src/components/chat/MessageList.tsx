import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/chat";
import { cn } from "@/lib/utils";
import { formatMessageTime, startsTimeGroup } from "./message-helpers";
import { t } from "@/lib/i18n";

export type MessageListProps = { messages: ChatMessage[]; uid: string };

export function MessageList({ messages, uid }: MessageListProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const previousIds = useRef(new Set<string>());
  const [unread, setUnread] = useState(false);
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const hasNew = messages.some((message) => !previousIds.current.has(message.id));
    previousIds.current = new Set(messages.map((message) => message.id));
    if (atBottom.current) element.scrollTop = element.scrollHeight;
    else if (hasNew) setUnread(true);
  }, [messages]);
  // Keyboard open/close (or rotation) resizes the list: stay pinned to the newest message.
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (atBottom.current) element.scrollTop = element.scrollHeight;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={viewport}
        role="log"
        aria-label={t.chat.conversation}
        aria-live="polite"
        className="h-full overflow-y-auto overscroll-contain px-4 py-5"
        onScroll={() => {
          const element = viewport.current;
          if (!element) return;
          atBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < 64;
          if (atBottom.current) setUnread(false);
        }}
      >
        {messages.map((message, index) => {
          const mine = message.senderId === uid;
          const previous = messages[index - 1];
          const timestamp = message.createdAt.toMillis();
          const grouped =
            !message.pending &&
            timestamp > 0 &&
            startsTimeGroup(
              previous && !previous.pending ? previous.createdAt.toMillis() : undefined,
              timestamp,
            );
          return (
            <div key={message.id}>
              {grouped && (
                <p className="my-5 text-center text-xs text-zinc-500">
                  <time dateTime={message.createdAt.toDate().toISOString()}>
                    {formatMessageTime(timestamp)}
                  </time>
                </p>
              )}
              <div className={cn("mb-2 flex flex-col", mine ? "items-end" : "items-start")}>
                <span className="sr-only">{mine ? t.chat.you : t.chat.twin}: </span>
                <p
                  className={cn(
                    "max-w-[85%] rounded-3xl px-4 py-3 whitespace-pre-wrap wrap-anywhere text-[15px] leading-relaxed",
                    mine
                      ? "rounded-br-md bg-lime-300 text-zinc-950"
                      : "rounded-bl-md bg-zinc-800 text-zinc-100",
                  )}
                >
                  {message.body}
                </p>
                {message.pending && (
                  <span className="mt-1 text-xs text-zinc-500">{t.chat.sending}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {unread && (
        <button
          type="button"
          className="absolute bottom-4 left-1/2 min-h-11 -translate-x-1/2 rounded-full bg-lime-300 px-5 text-sm font-medium text-black shadow-lg"
          onClick={() => {
            if (viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight;
            atBottom.current = true;
            setUnread(false);
          }}
        >
          {t.chat.newMessages}
        </button>
      )}
    </div>
  );
}
