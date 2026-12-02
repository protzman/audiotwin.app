import { useEffect, useState } from "react";
import { Flag, MoreHorizontal, ShieldBan, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  blockPair,
  reportPair,
  sendMessage,
  subscribeMessages,
  type ChatMessage,
} from "@/lib/chat";
import type { PairDoc } from "@/lib/match/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Composer } from "./Composer";
import { MessageList } from "./MessageList";

export type ChatRoomProps = {
  pairKey: string;
  uid: string;
  twinName: string;
  status: PairDoc["status"];
};
const icebreakers = [
  "What's your #1 song this year?",
  "Which artist deserves more love?",
  "What's your dream concert?",
];

// Keyed state prevents a previous room's messages or drafts appearing in another room.
export default function ChatRoom(props: ChatRoomProps) {
  return <Room key={`${props.pairKey}:${props.uid}`} {...props} />;
}

function Room({ pairKey, uid, twinName, status }: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [locallyBlocked, setLocallyBlocked] = useState(false);
  const [dialog, setDialog] = useState<"menu" | "block" | "report" | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const blocked = status === "blocked" || locallyBlocked;
  const disabled = blocked || status !== "active";
  useEffect(
    () =>
      subscribeMessages(
        pairKey,
        (next) => {
          setMessages(next);
          setLoaded(true);
          setFailed(false);
        },
        () => {
          setFailed(true);
          setLoaded(true);
        },
      ),
    [pairKey],
  );
  async function send() {
    const body = draft;
    try {
      await sendMessage(pairKey, uid, body);
      setDraft((current) => (current === body ? "" : current));
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
      toast.error(
        code === "permission-denied" ? "Slow down a sec" : "Message couldn't send. Try again.",
      );
    }
  }
  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      if (dialog === "block") {
        await blockPair(pairKey, uid);
        setLocallyBlocked(true);
        toast.success("Chat blocked");
      } else {
        await reportPair(pairKey, uid, reason);
        setReason("");
        toast.success("Report received. Thank you.");
      }
      setDialog(null);
    } catch {
      toast.error("Couldn't save that. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      aria-label={`Chat with ${twinName}`}
      className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden rounded-t-2xl border border-b-0 border-white/10 bg-zinc-950/80 text-zinc-100 backdrop-blur-md md:rounded-2xl md:border-b"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-300">
          <Sparkles />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold tracking-[0.25em] text-lime-300 uppercase">
            Same sound. New connection.
          </p>
          <h1 className="truncate text-xl font-bold">{twinName}</h1>
        </div>
        <Button
          variant="ghost"
          className="size-12"
          aria-label="Chat options"
          onClick={() => setDialog("menu")}
        >
          <MoreHorizontal />
        </Button>
      </header>
      {disabled && (
        <p
          role="status"
          className="border-b border-white/10 bg-zinc-900 px-4 py-3 text-sm text-zinc-300"
        >
          {blocked
            ? "This chat is blocked. You don't need to do anything else."
            : "Your twin hasn't joined yet. Your conversation can start when they arrive."}
        </p>
      )}
      {failed ? (
        <div
          role="alert"
          className="flex flex-1 items-center justify-center p-6 text-center text-zinc-400"
        >
          Couldn't load this conversation. Reopen the chat to try again.
        </div>
      ) : !loaded ? (
        <p role="status" className="flex-1 p-6 text-center text-zinc-400">
          Tuning in…
        </p>
      ) : messages.length ? (
        <MessageList messages={messages} uid={uid} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 overflow-y-auto p-6 text-center">
          <Sparkles className="size-10 text-lime-300" />
          <h2 className="text-2xl font-bold">Say hi to your Audio Twin 👋</h2>
          <p className="max-w-xs text-sm text-zinc-400">
            Your taste already clicked. Start with a little music talk.
          </p>
          <div className="grid w-full max-w-sm gap-2">
            {icebreakers.map((text) => (
              <button
                key={text}
                type="button"
                disabled={disabled}
                onClick={() => setDraft(text)}
                className="min-h-12 rounded-xl border border-lime-300/20 px-4 py-3 text-sm text-lime-200 hover:bg-lime-300/10 focus-visible:outline-2 focus-visible:outline-lime-300 disabled:opacity-40"
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      )}
      <Composer value={draft} onChange={setDraft} onSend={send} disabled={disabled} />
      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setDialog(null);
        }}
      >
        <DialogContent className="border border-zinc-700 bg-zinc-950 text-zinc-100">
          <DialogHeader>
            <DialogTitle>
              {dialog === "menu"
                ? "Chat options"
                : dialog === "block"
                  ? "Block this chat?"
                  : "Report this chat"}
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              {dialog === "menu"
                ? "Make this space comfortable for you."
                : dialog === "block"
                  ? "Both of you will be unable to send more messages in this conversation."
                  : "Tell us what happened. Your report will be sent for review."}
            </DialogDescription>
          </DialogHeader>
          {dialog === "menu" ? (
            <div className="grid gap-2">
              <Button
                variant="ghost"
                disabled={blocked}
                className="min-h-12 justify-start"
                onClick={() => setDialog("block")}
              >
                <ShieldBan />
                Block
              </Button>
              <Button
                variant="ghost"
                className="min-h-12 justify-start"
                onClick={() => setDialog("report")}
              >
                <Flag />
                Report
              </Button>
            </div>
          ) : (
            <>
              {dialog === "report" && (
                <div>
                  <label htmlFor="report-reason" className="mb-2 block text-sm">
                    Reason
                  </label>
                  <textarea
                    id="report-reason"
                    value={reason}
                    disabled={busy}
                    maxLength={500}
                    onChange={(event) => setReason(event.target.value)}
                    rows={4}
                    className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-base focus-visible:outline-lime-300"
                  />
                  <p className="text-right text-xs text-zinc-400">{reason.length}/500</p>
                </div>
              )}
              <DialogFooter className="border-zinc-800 bg-zinc-900">
                <Button
                  variant="ghost"
                  className="min-h-11"
                  disabled={busy}
                  onClick={() => setDialog(null)}
                >
                  Cancel
                </Button>
                <Button
                  className="min-h-11 bg-lime-300 text-black hover:bg-lime-200"
                  disabled={busy || (dialog === "report" && !reason.trim())}
                  onClick={() => void confirm()}
                >
                  {busy ? "Saving…" : dialog === "block" ? "Block chat" : "Send report"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
