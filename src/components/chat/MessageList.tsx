import { useState, type ReactNode } from "react";
import type { ChatMessage } from "@/lib/chat";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent, MessageFooter, MessageHeader } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { formatClock, formatMessageTime, startsTimeGroup } from "./message-helpers";
import { lastRead } from "@/lib/chat-read";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type MessageListProps = {
  messages: ChatMessage[];
  uid: string;
  /** Group chats: sender names, shown above each run of someone else's messages. */
  names?: Record<string, string>;
  /** Shown above the first message (the safety reminder). */
  intro?: ReactNode;
  /** The room path, to open at the first message I haven't read (see lib/chat-read). */
  room?: string;
};

/**
 * One color per group member (sorted uid order). OKLCH with equal lightness (0.82) and chroma
 * (0.09), hues 60° apart and skipping the primary lime (128°), so no one looks louder or like
 * "you". Near-black text on these is ~11:1 contrast (WCAG AAA). Full class strings for Tailwind.
 */
const MEMBER_COLORS = [
  "text-[oklch(0.82_0.09_190)]", // teal
  "text-[oklch(0.82_0.09_250)]", // sky
  "text-[oklch(0.82_0.09_310)]", // lilac
  "text-[oklch(0.82_0.09_10)]", // rose
  "text-[oklch(0.82_0.09_70)]", // sand
];
const MEMBER_BUBBLES = [
  "*:data-[slot=bubble-content]:bg-[oklch(0.82_0.09_190)]",
  "*:data-[slot=bubble-content]:bg-[oklch(0.82_0.09_250)]",
  "*:data-[slot=bubble-content]:bg-[oklch(0.82_0.09_310)]",
  "*:data-[slot=bubble-content]:bg-[oklch(0.82_0.09_10)]",
  "*:data-[slot=bubble-content]:bg-[oklch(0.82_0.09_70)]",
].map((bg) => `${bg} *:data-[slot=bubble-content]:text-zinc-950`);

const RUN_GAP = 2 * 60 * 1000;
const millis = (m: ChatMessage | undefined) => (m && !m.pending ? m.createdAt.toMillis() : 0);

/** Messages in runs per sender: name on top (groups), time under the last bubble of the run. */
export function MessageList({ messages, uid, names, intro, room }: MessageListProps) {
  const order = names ? Object.keys(names).sort() : [];
  // Fixed when the chat opens: reading it while it's open mustn't move the divider.
  const [firstUnread] = useState(() => {
    if (!room) return null;
    const read = lastRead(room);
    return messages.find((m) => m.senderId !== uid && millis(m) > read)?.id ?? null;
  });
  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition={firstUnread ? "last-anchor" : "end"}>
      <MessageScroller className="flex-1">
        <MessageScrollerViewport
          role="log"
          aria-label={t.chat.conversation}
          aria-live="polite"
          className="px-4 py-5"
        >
          <MessageScrollerContent className="gap-0">
            {intro && <div className="pb-1">{intro}</div>}
            {messages.map((message, index) => {
              const mine = message.senderId === uid;
              const previous = messages[index - 1];
              const next = messages[index + 1];
              const time = millis(message);
              const dayBreak =
                time > 0 &&
                startsTimeGroup(previous && !previous.pending ? millis(previous) : undefined, time);
              const firstOfRun =
                dayBreak ||
                previous?.senderId !== message.senderId ||
                time - millis(previous) > RUN_GAP;
              const lastOfRun =
                !next ||
                next.senderId !== message.senderId ||
                millis(next) - time > RUN_GAP ||
                startsTimeGroup(time, millis(next));
              const color = order.indexOf(message.senderId) % MEMBER_COLORS.length;
              const inGroup = !!names && !mine;
              const name = mine ? t.chat.you : (names?.[message.senderId] ?? t.chat.twin);
              return (
                <MessageScrollerItem
                  key={message.id}
                  messageId={message.id}
                  scrollAnchor={message.id === firstUnread}
                  className={lastOfRun ? "pb-3" : "pb-1"}
                >
                  {message.id === firstUnread && (
                    <p
                      role="separator"
                      className="my-3 flex items-center gap-3 text-xs font-semibold text-lime-300 before:h-px before:flex-1 before:bg-lime-300/40 after:h-px after:flex-1 after:bg-lime-300/40"
                    >
                      {t.chat.unreadDivider}
                    </p>
                  )}
                  {dayBreak && (
                    <p className="my-4 text-center text-xs text-zinc-500">
                      <time dateTime={message.createdAt.toDate().toISOString()}>
                        {formatMessageTime(time)}
                      </time>
                    </p>
                  )}
                  <Message align={mine ? "end" : "start"}>
                    <MessageContent className="gap-1">
                      {inGroup && firstOfRun && (
                        <MessageHeader aria-hidden="true" className="gap-1.5">
                          <span className={cn("font-semibold", MEMBER_COLORS[color])}>{name}</span>
                          {time > 0 && (
                            <time
                              dateTime={message.createdAt.toDate().toISOString()}
                              className="font-normal text-zinc-500"
                            >
                              {formatClock(time)}
                            </time>
                          )}
                        </MessageHeader>
                      )}
                      <span className="sr-only">{name}: </span>
                      <Bubble
                        variant={mine ? "default" : "muted"}
                        align={mine ? "end" : "start"}
                        className={cn(inGroup && MEMBER_BUBBLES[color])}
                      >
                        <BubbleContent className="rounded-2xl px-4 py-2.5 text-[15px] whitespace-pre-wrap wrap-anywhere">
                          {message.body}
                        </BubbleContent>
                      </Bubble>
                      {(message.pending || (lastOfRun && time > 0 && !(inGroup && firstOfRun))) && (
                        <MessageFooter className="text-[11px] font-normal text-zinc-500">
                          {message.pending ? (
                            t.chat.sending
                          ) : (
                            <time dateTime={message.createdAt.toDate().toISOString()}>
                              {formatClock(time)}
                            </time>
                          )}
                        </MessageFooter>
                      )}
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              );
            })}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton aria-label={t.chat.newMessages} />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
