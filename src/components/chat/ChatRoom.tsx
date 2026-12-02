import { useEffect, useState } from "react";
import { Flag, MoreHorizontal, ShieldAlert, ShieldBan, Sparkles, X } from "lucide-react";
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
import TipLink from "@/components/TipLink";
import { TIP_URL } from "@/lib/tip";
import { Composer } from "./Composer";
import { MessageList } from "./MessageList";

export type ChatRoomProps = {
  pairKey: string;
  uid: string;
  twinName: string;
  /** Shown under the name, e.g. "Falls Church ⟷ Gent". */
  subtitle?: string;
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

function Room({ pairKey, uid, twinName, subtitle, status }: ChatRoomProps) {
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
      className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden border-t border-white/10 bg-zinc-950/80 text-zinc-100 backdrop-blur-md md:rounded-2xl md:border"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-white/10 py-1.5 pr-1.5 pl-4">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold">{twinName}</h1>
          {subtitle && <p className="truncate text-sm text-lime-300">{subtitle}</p>}
        </div>
        <Button
          variant="ghost"
          className="size-10"
          aria-label="Chat options"
          onClick={() => setDialog("menu")}
        >
          <MoreHorizontal />
        </Button>
      </header>
      <SafetyNote pairKey={pairKey} />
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
      <div className="relative shrink-0">
        <TipNudge pairKey={pairKey} messages={messages} blocked={blocked} />
        <Composer value={draft} onChange={setDraft} onSend={send} disabled={disabled} />
      </div>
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

/** One-line safety reminder at the top of every chat; dismissible per chat. */
function SafetyNote({ pairKey }: { pairKey: string }) {
  const key = `audiotwin-safety-seen:${pairKey}`;
  const [hidden, setHidden] = useState(() => localStorage.getItem(key) === "1");
  if (hidden) return null;
  return (
    <div className="flex shrink-0 items-start gap-2 border-b border-white/10 bg-amber-300/10 px-4 py-2 text-xs text-amber-100">
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden="true" />
      <p className="flex-1">
        Stay safe: don't click links or share personal details like your phone number, address or
        passwords. Report anything suspicious from the ⋯ menu.
      </p>
      <button
        type="button"
        aria-label="Dismiss safety tip"
        className="-m-1 p-1 text-amber-200/70 hover:text-amber-100"
        onClick={() => {
          localStorage.setItem(key, "1");
          setHidden(true);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

/**
 * Once a real conversation has started (3+ messages, both twins have sent one), float the same
 * "Enjoying AudioTwin?" tip card over the bottom of the chat, once per chat. Never in a blocked
 * chat or when no tip page is configured.
 */
function TipNudge({
  pairKey,
  messages,
  blocked,
}: {
  pairKey: string;
  messages: { senderId: string; pending: boolean }[];
  blocked: boolean;
}) {
  const key = `audiotwin-tip-nudge:${pairKey}`;
  const [seen, setSeen] = useState(() => localStorage.getItem(key) === "1");
  const sent = messages.filter((m) => !m.pending);
  const talking = sent.length >= 3 && new Set(sent.map((m) => m.senderId)).size >= 2;
  if (!TIP_URL || seen || blocked || !talking) return null;
  const close = () => {
    localStorage.setItem(key, "1");
    setSeen(true);
  };
  return (
    <div className="absolute inset-x-3 bottom-full mb-2 shadow-xl shadow-black/40">
      <TipLink
        variant="card"
        placement="chat_nudge"
        onClick={close}
        className="bg-zinc-900/80 pr-12 backdrop-blur-md"
      />
      <button
        type="button"
        aria-label="Close"
        onClick={close}
        className="absolute top-2 right-2 rounded-full p-1.5 text-muted-foreground hover:text-foreground"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
