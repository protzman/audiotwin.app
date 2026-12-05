import { useEffect, useState, type ReactNode } from "react";
import { Flag, MoreHorizontal, ShieldBan, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import {
  leaveRoom,
  reportRoom,
  sendMessage,
  subscribeMessages,
  type ChatMessage,
} from "@/lib/chat";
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
import { markRead } from "@/lib/chat-read";
import { MessageList } from "./MessageList";
import { WithArrows } from "@/components/Arrows";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type ChatRoomProps = {
  /** Document path of the room: `pairs/{pairKey}` or `tasteMatches/{id}` (see lib/chat). */
  room: string;
  /** twin (default), Top-5 twin ("one"), or a taste group. */
  kind?: "twin" | "one" | "group";
  uid: string;
  twinName: string;
  /** Shown under the name, e.g. "Falls Church ⟷ Gent". */
  subtitle?: string;
  /** "blocked" also covers leaving a taste match; "ended" = closed by the server. */
  status: "waiting" | "active" | "blocked" | "ended";
  /** Groups: anonymous names per member uid, shown above their messages. */
  names?: Record<string, string>;
  /** Taste matches: the artists they share, for the empty state. */
  shared?: string[];
  /** Inbox owns the outer pane and supplies navigation/settings beside the room controls. */
  embedded?: boolean;
  headerStart?: ReactNode;
  headerActions?: ReactNode;
  /** Called once I've left or blocked this room. */
  onLeft?: () => void;
};

// Keyed state prevents a previous room's messages or drafts appearing in another room.
export default function ChatRoom(props: ChatRoomProps) {
  return <Room key={`${props.room}:${props.uid}`} {...props} />;
}

function Room({
  room,
  kind = "twin",
  names,
  shared = [],
  uid,
  twinName,
  subtitle,
  status,
  embedded,
  headerStart,
  headerActions,
  onLeft,
}: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [locallyBlocked, setLocallyBlocked] = useState(false);
  const [dialog, setDialog] = useState<"menu" | "block" | "report" | null>(null);
  const [reason, setReason] = useState("");
  /** Groups: the alias of the member a report is about, if the reporter picks one. */
  const [reportedAlias, setReportedAlias] = useState("");
  const others = names
    ? Object.entries(names)
        .filter(([member]) => member !== uid)
        .map(([, alias]) => alias)
        .sort()
    : [];
  const [busy, setBusy] = useState(false);
  const isGroup = kind === "group";
  // Old twin chats keep their per-chat "seen" flags, which were keyed by the bare pairKey.
  const noteKey = room.startsWith("pairs/") ? room.slice(6) : room;
  const blocked = status === "blocked" || locallyBlocked;
  const disabled = blocked || status !== "active";
  useEffect(
    () =>
      subscribeMessages(
        room,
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
    [room],
  );
  // Everything on screen counts as read while the tab is visible (clears the inbox dot).
  useEffect(() => {
    const newest = messages.findLast((m) => !m.pending);
    if (!newest) return;
    const mark = () => {
      if (document.visibilityState === "visible") markRead(room, newest.createdAt.toMillis());
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [messages, room]);
  async function send() {
    const body = draft;
    try {
      await sendMessage(room, uid, body);
      setDraft((current) => (current === body ? "" : current));
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
      toast.error(code === "permission-denied" ? t.chat.slowDown : t.chat.sendFailed);
    }
  }
  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      if (dialog === "block") {
        onLeft?.();
        await leaveRoom(room, uid);
        setLocallyBlocked(true);
        toast.success(isGroup ? t.chat.leftNote : t.chat.blockedToast);
      } else {
        await reportRoom(room, uid, reason, reportedAlias || undefined);
        setReason("");
        setReportedAlias("");
        toast.success(t.chat.reported);
      }
      setDialog(null);
    } catch {
      toast.error(t.chat.actionFailed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      aria-label={t.chat.with(twinName)}
      className={cn(
        "flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-zinc-950/80 text-zinc-100 backdrop-blur-md",
        !embedded && "mx-auto max-w-3xl border-t border-white/10 md:rounded-2xl md:border",
      )}
    >
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border pr-3 pl-4">
        {headerStart}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold">{twinName}</h1>
          {subtitle && (
            <p className="truncate text-sm text-lime-300">
              <WithArrows text={subtitle} />
            </p>
          )}
        </div>
        {headerActions}
        <Button
          variant="ghost"
          className="size-10"
          aria-label={t.chat.options}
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
            ? isGroup
              ? t.chat.leftNote
              : t.chat.blockedNote
            : status === "ended"
              ? t.chat.endedNote
              : t.chat.notJoined}
        </p>
      )}
      {failed ? (
        <div
          role="alert"
          className="flex flex-1 items-center justify-center p-6 text-center text-zinc-400"
        >
          {t.chat.loadFailed}
        </div>
      ) : !loaded ? (
        <p role="status" className="flex-1 p-6 text-center text-zinc-400">
          {t.chat.tuningIn}
        </p>
      ) : messages.length ? (
        <MessageList
          messages={messages}
          uid={uid}
          names={names}
          room={room}
          intro={<SafetyNote />}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center gap-5 overflow-y-auto p-6 pt-5 text-center">
          <SafetyNote />
          <div className="flex-1" />
          <Sparkles className="size-10 text-lime-300" />
          <h2 className="text-2xl font-bold">
            {isGroup ? t.chat.groupHi : kind === "one" ? t.chat.oneHi : t.chat.sayHi}
          </h2>
          <p className="max-w-xs text-sm text-zinc-400">
            {isGroup
              ? t.chat.groupHiBody(shared.join(", "))
              : kind === "one"
                ? t.chat.oneHiBody
                : t.chat.sayHiBody}
          </p>
          <div className="grid w-full max-w-sm gap-2">
            {t.chat.icebreakers.map((text) => (
              <Button
                key={text}
                variant="secondary"
                disabled={disabled}
                onClick={() => setDraft(text)}
                // Plain shadcn secondary; only wraps long suggestions onto a second line.
                className="h-auto min-h-10 py-2 whitespace-normal"
              >
                {text}
              </Button>
            ))}
          </div>
          <div className="flex-1" />
        </div>
      )}
      <div className="relative shrink-0">
        <TipNudge pairKey={noteKey} messages={messages} blocked={blocked} />
        <Composer value={draft} onChange={setDraft} onSend={send} disabled={disabled} />
      </div>
      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setDialog(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog === "menu"
                ? t.chat.options
                : dialog === "block"
                  ? isGroup
                    ? t.chat.leaveTitle
                    : t.chat.blockTitle
                  : t.chat.reportTitle}
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              {dialog === "menu"
                ? t.chat.menuBody
                : dialog === "block"
                  ? isGroup
                    ? t.chat.leaveBody
                    : t.chat.blockBody
                  : t.chat.reportBody}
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
                {isGroup ? t.chat.leaveGroup : t.chat.block}
              </Button>
              <Button
                variant="ghost"
                className="min-h-12 justify-start"
                onClick={() => setDialog("report")}
              >
                <Flag />
                {t.chat.report}
              </Button>
            </div>
          ) : (
            <>
              {dialog === "report" && others.length > 0 && (
                <fieldset className="grid gap-2">
                  <legend className="mb-2 text-sm">{t.chat.reportWho}</legend>
                  <div className="flex flex-wrap gap-2">
                    {others.map((alias) => (
                      <Button
                        key={alias}
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-pressed={reportedAlias === alias}
                        disabled={busy}
                        onClick={() => setReportedAlias((a) => (a === alias ? "" : alias))}
                        className={cn(
                          "min-h-11 rounded-full",
                          reportedAlias === alias && "border-lime-300 bg-lime-300/10 text-lime-200",
                        )}
                      >
                        {alias}
                      </Button>
                    ))}
                  </div>
                </fieldset>
              )}
              {dialog === "report" && (
                <div>
                  <label htmlFor="report-reason" className="mb-2 block text-sm">
                    {t.chat.reason}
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
              <DialogFooter>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  disabled={busy}
                  onClick={() => setDialog(null)}
                >
                  {t.common.cancel}
                </Button>
                <Button
                  className="min-h-11 bg-lime-300 text-black hover:bg-lime-200"
                  disabled={busy || (dialog === "report" && !reason.trim())}
                  onClick={() => void confirm()}
                >
                  {busy
                    ? t.common.saving
                    : dialog === "block"
                      ? isGroup
                        ? t.chat.leaveGroup
                        : t.chat.blockChat
                      : t.chat.sendReport}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Safety reminder at the top of every conversation, styled like the date lines. */
function SafetyNote() {
  return <p className="mx-auto max-w-xs text-center text-xs text-zinc-500">{t.chat.safety}</p>;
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
      <Button
        variant="ghost"
        size="icon"
        aria-label={t.common.close}
        onClick={close}
        className="absolute top-2 right-2 rounded-full text-muted-foreground"
      >
        <X />
      </Button>
    </div>
  );
}
