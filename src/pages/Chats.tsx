import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, MessageCircle, Settings2, Sparkles, Users } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import Page from "@/components/Page";
import ChatRoom from "@/components/chat/ChatRoom";
import NameSettings from "@/components/NameSettings";
import TipLink from "@/components/TipLink";
import UnreadDot from "@/components/UnreadDot";
import { useUnreadRooms } from "@/lib/chat-read";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { buildChatSlots, type ChatSlot } from "@/lib/chat-slots";
import { pairRoom, tasteRoom } from "@/lib/chat";
import { useTasteMatches } from "@/lib/taste/matches";
import { usePair, useUserCard } from "@/lib/live";
import { WithArrows } from "@/components/Arrows";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import "./chats.css";

export default function Chats() {
  const { chatId } = useParams();
  const { user } = useAuth();
  const uid = user!.uid;
  const card = useUserCard(uid);
  const pairKey = card.data?.role !== "conflict" ? card.data?.pairKey : null;
  const pair = usePair(pairKey);
  const subtitle = card.data ? `${card.data.selfGeo.name} ⟷ ${card.data.twinGeo.name}` : undefined;
  const taste = useTasteMatches(card.data ? uid : null);
  const slots = buildChatSlots({ uid, pair: pair.data, twinSubtitle: subtitle, taste });
  const openTaste = [taste.one, ...taste.groups].find((m) => m && m.id === chatId) ?? null;
  const roomOf = (slot: ChatSlot) =>
    slot.state !== "active"
      ? null
      : slot.kind === "twin"
        ? pairKey
          ? pairRoom(pairKey)
          : null
        : tasteRoom(slot.id);
  const unread = useUnreadRooms(
    uid,
    slots.map(roomOf).filter((r): r is string => !!r),
  );
  const selected = slots.find((slot) => slot.id === chatId);
  const openTwin = selected?.kind === "twin" && selected.state === "active";
  const twinUid = openTwin
    ? pair.data?.memberA === uid
      ? pair.data.memberB
      : pair.data?.memberA
    : null;
  const twin = useUserCard(twinUid);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const loading = card.loading || pair.loading || taste.loading;

  // A taste chat that was open can disappear: I left it, the other person blocked, the group
  // ended. Leaving ends access, so go back to the list instead of showing "not found".
  const navigate = useNavigate();
  const shown = useRef<string | null>(null);
  const leftByMe = useRef<string | null>(null);
  useEffect(() => {
    if (openTaste) {
      shown.current = openTaste.id;
      return;
    }
    if (taste.loading || !chatId || shown.current !== chatId) return;
    shown.current = null;
    if (leftByMe.current !== chatId) toast(t.chat.endedNote);
    leftByMe.current = null;
    void navigate("/chat", { replace: true });
  }, [openTaste, taste.loading, chatId, navigate]);
  const failed = card.error || pair.error;

  return (
    <Page
      bare
      wide
      map={
        card.data
          ? {
              state: slots[0].state === "active" ? "connected" : "waiting",
              self: card.data.selfGeo,
              twin: card.data.twinGeo,
            }
          : "keep"
      }
    >
      <div className="chat-inbox min-h-0 flex-1 md:my-3" data-selected={!!chatId}>
        <aside className="chat-inbox-list flex min-h-0 flex-col border-t border-border bg-zinc-950 md:rounded-l-2xl md:border">
          {/* h-16 matches the open chat's header so the two bars line up on desktop. */}
          <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border pr-3 pl-5">
            <h1 className="text-xl font-black">{t.inbox.title}</h1>
            <Link to="/me" className={cn(buttonVariants({ variant: "ghost" }), "h-10")}>
              {t.inbox.myCard}
            </Link>
          </header>
          <nav
            aria-label={t.inbox.title}
            className="min-h-0 flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]"
          >
            <ul className="p-2">
              {slots.map((slot) => (
                <SlotRow
                  key={slot.id}
                  slot={slot}
                  selected={chatId === slot.id}
                  unread={unread.has(roomOf(slot) ?? "") && chatId !== slot.id}
                />
              ))}
            </ul>
            {!card.loading && !card.data && !card.error && (
              <Link
                to="/submit"
                className={cn(buttonVariants({ variant: "outline" }), "mx-5 my-3 min-h-11")}
              >
                {t.inbox.createCard}
              </Link>
            )}
            {failed && (
              <p role="alert" className="px-5 py-3 text-sm text-muted-foreground">
                {t.inbox.loadFailed}
              </p>
            )}
          </nav>
        </aside>
        <div className="chat-inbox-conversation flex min-h-0 min-w-0 flex-col bg-zinc-950 md:rounded-r-2xl md:border md:border-l-0">
          {openTaste ? (
            <ChatRoom
              room={tasteRoom(openTaste.id)}
              kind={openTaste.doc.kind}
              uid={uid}
              twinName={selected?.title ?? ""}
              subtitle={openTaste.doc.shared.join(", ")}
              status={
                openTaste.doc.left.includes(uid)
                  ? "blocked"
                  : openTaste.doc.status === "ended"
                    ? "ended"
                    : "active"
              }
              names={openTaste.doc.kind === "group" ? openTaste.doc.aliases : undefined}
              shared={openTaste.doc.shared}
              onLeft={() => (leftByMe.current = openTaste.id)}
              embedded
              headerStart={<BackToChats />}
            />
          ) : chatId && openTwin && pairKey && pair.data && card.data ? (
            <ChatRoom
              room={pairRoom(pairKey)}
              uid={uid}
              twinName={
                twin.data?.revealName && twin.data.displayName
                  ? twin.data.displayName
                  : t.chat.yourTwin
              }
              subtitle={subtitle}
              status={pair.data.status}
              embedded
              headerStart={<BackToChats />}
              headerActions={
                <Button
                  variant="ghost"
                  className="size-11 shrink-0"
                  aria-label={t.inbox.settings}
                  onClick={() => setSettingsOpen(true)}
                >
                  <Settings2 />
                </Button>
              }
            />
          ) : (
            <>
              {chatId && (
                <header className="flex shrink-0 items-center gap-2 border-b border-border p-2 md:hidden">
                  <BackToChats />
                  <span className="font-semibold">{t.inbox.title}</span>
                </header>
              )}
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto p-6 text-center">
                <MessageCircle aria-hidden="true" className="size-12 text-primary" />
                <h2 className="text-xl font-bold">
                  {chatId
                    ? loading
                      ? t.common.loading
                      : failed
                        ? t.inbox.loadFailed
                        : selected?.title || t.notFound.chat
                    : t.inbox.emptyTitle}
                </h2>
                <p className="max-w-xs text-sm text-muted-foreground">
                  {chatId ? (
                    loading || failed ? null : (
                      <WithArrows text={selected?.subtitle} />
                    )
                  ) : (
                    t.inbox.emptyBody
                  )}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
      <Dialog open={settingsOpen && openTwin} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.inbox.settings}</DialogTitle>
          </DialogHeader>
          {card.data && <NameSettings uid={uid} card={card.data} bare />}
          <TipLink variant="card" />
        </DialogContent>
      </Dialog>
    </Page>
  );
}

function BackToChats() {
  return (
    <Button
      variant="ghost"
      size="icon"
      nativeButton={false}
      render={<Link to="/chat" aria-label={t.inbox.back} />}
      className="size-10 shrink-0 md:hidden"
    >
      <ArrowLeft />
    </Button>
  );
}

function SlotRow({
  slot,
  selected,
  unread,
}: {
  slot: ChatSlot;
  selected: boolean;
  unread: boolean;
}) {
  const Icon = slot.kind === "group" ? Users : slot.kind === "one" ? Sparkles : MessageCircle;
  const content = (
    <>
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-full",
          slot.state === "active"
            ? "bg-primary/15 text-primary"
            : "bg-white/5 text-muted-foreground",
        )}
      >
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-bold">
          {slot.title}
          {unread && <UnreadDot />}
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">
          <WithArrows text={slot.subtitle} />
        </span>
      </span>
      {slot.state === "active" && (
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      )}
    </>
  );
  const className = cn(
    "flex min-h-22 w-full items-center gap-3 rounded-xl px-3 py-4 text-left",
    selected && "bg-primary/10",
    slot.state !== "active" && "opacity-70",
  );
  return (
    <li>
      {slot.state === "active" ? (
        <Link
          to={slot.href}
          aria-current={selected ? "page" : undefined}
          className={cn(
            className,
            "hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-primary",
          )}
        >
          {content}
        </Link>
      ) : (
        <div aria-disabled="true" className={className}>
          {content}
        </div>
      )}
    </li>
  );
}
