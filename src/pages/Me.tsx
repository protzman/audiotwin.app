import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { MessageCircle, Sparkles } from "lucide-react";
import Connecting from "@/components/Connecting";
import { toast } from "sonner";
import Page from "@/components/Page";
import NameSettings from "@/components/NameSettings";
import TipLink from "@/components/TipLink";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlreadyMatchedError, startOver } from "@/lib/deleteData";
import { useAuth } from "@/lib/auth";
import { pairRoom, reportRoom } from "@/lib/chat";
import { track } from "@/lib/analytics";
import { usePair, useUserCard } from "@/lib/live";
import TellFriends from "@/components/TellFriends";
import { useTasteMatches } from "@/lib/taste/matches";
import { useTwinProfile } from "@/lib/match/twinProfile";
import { useUnreadRooms } from "@/lib/chat-read";
import UnreadDot from "@/components/UnreadDot";
import { tasteRoom } from "@/lib/chat";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function Me() {
  const { user } = useAuth();
  const uid = user!.uid;
  const card = useUserCard(uid);
  const isMember = card.data && card.data.role !== "conflict";
  const pair = usePair(isMember ? card.data!.pairKey : null);
  // Taste matching is for anyone with a card, "conflict" cards included (same rule as /chat).
  const taste = useTasteMatches(card.data ? uid : null);
  const hasTasteMatch = !!taste.one || taste.groups.length > 0;
  const twinProfile = useTwinProfile(card.data ? uid : null);
  const needsReupload = !twinProfile.loading && !twinProfile.data;

  const pairKey = card.data?.pairKey;
  const twinUid = pair.data
    ? pair.data.memberA === uid
      ? pair.data.memberB
      : pair.data.memberA
    : null;
  const connected = !!pair.data?.memberB;
  const twinRoom = connected && pairKey ? pairRoom(pairKey) : null;
  const tasteRooms = [taste.one, ...taste.groups].flatMap((m) => (m ? [tasteRoom(m.id)] : []));
  const unread = useUnreadRooms(uid, twinRoom ? [twinRoom, ...tasteRooms] : tasteRooms);
  const tasteUnread = tasteRooms.some((r) => unread.has(r));
  const twin = useUserCard(connected ? twinUid : null);
  const [sharing, setSharing] = useState(false);
  // Offer sharing once, right after a card is locked in (per card, on this device).
  const sharePromptKey = `audiotwin-share-prompted:${pairKey}`;
  const canPrompt =
    !!pair.data &&
    !connected &&
    !!pairKey &&
    !needsReentry(card.data?.createdAt) &&
    !localStorage.getItem(sharePromptKey);
  useEffect(() => {
    if (!canPrompt) return;
    const t = setTimeout(() => {
      localStorage.setItem(sharePromptKey, "1");
      setSharing(true);
    }, 1200);
    return () => clearTimeout(t);
  }, [canPrompt, sharePromptKey]);
  const seenKey = `audiotwin-match-seen:${pairKey}`;
  useEffect(() => {
    if (connected && pairKey && localStorage.getItem(seenKey) !== "1") {
      track("matched");
      localStorage.setItem(seenKey, "1");
    }
  }, [connected, pairKey, seenKey]);

  // Wait for the pair (and the twin's card once matched): otherwise the waiting screen flashes
  // for a moment before "your twin is here".
  if (card.loading || pair.loading || twin.loading || twinProfile.loading) return <Connecting />;
  if (!card.data) return <Navigate to="/submit" replace />;

  const c = card.data;
  if (c.role === "conflict") return <Conflict uid={uid} pairKey={c.pairKey} />;

  // Waiting cards from before the one-row change can't be found by new twins: these have to
  // update once. It's the re-upload page, so the card, its place and any top 5 are kept.
  if (!connected && needsReentry(c.createdAt) && !twinProfile.data) return <MustUpdate />;

  if (connected) {
    const revealed = twin.data?.revealName ? twin.data.displayName : undefined;
    return (
      <Page map={{ state: "connected", self: c.selfGeo, twin: c.twinGeo }}>
        <section className="flex min-h-[55dvh] flex-col justify-end pb-6">
          <p className="font-mono text-sm font-semibold text-primary">
            {t.me.match(c.selfGeo.name, c.twinGeo.name)}
          </p>
          <h1 className="mt-3 text-4xl leading-tight font-black text-balance">
            {revealed ? t.me.namedHere(revealed) : t.me.twinHere(c.twinGeo.name)}
          </h1>
          <p className="mt-3 text-muted-foreground">{t.me.matchedBody}</p>
          <Link
            to="/chat/twin"
            className={cn(buttonVariants({ size: "lg" }), "mt-6 h-12 rounded-full font-bold")}
          >
            {t.me.viewChat}
            {twinRoom && unread.has(twinRoom) && <UnreadDot className="ml-1 bg-zinc-950" />}
          </Link>
          {hasTasteMatch && (
            <TasteMatchesNote
              count={(taste.one ? 1 : 0) + taste.groups.length}
              unread={tasteUnread}
            />
          )}
        </section>
        {!taste.loading && !taste.profile && <TasteLink />}
        <NameSettings uid={uid} card={c} />
      </Page>
    );
  }

  return (
    <Page map={{ state: "waiting", self: c.selfGeo, twin: c.twinGeo }}>
      <section className="flex min-h-[55dvh] flex-col justify-end pb-6">
        <p className="flex items-center gap-2 font-mono text-sm font-semibold text-primary">
          {t.me.cardLocked}
          <Badge variant="outline" className="rounded-full border-primary text-primary">
            {t.me.waiting}
          </Badge>
        </p>
        <h1 className="mt-3 text-4xl leading-tight font-black text-balance">
          {t.me.notYet(c.twinGeo.name)}
        </h1>
        <p className="mt-3 text-muted-foreground">{t.me.waitingBody}</p>
        {pair.data && (
          <TellFriends
            className="mt-6"
            open={sharing}
            onOpenChange={setSharing}
            poster={{
              twinCity: c.twinGeo.name,
              twinCountry: c.twinGeo.cc,
              artistA: pair.data.artistA,
              artistB: pair.data.artistB,
              listeningDecade: pair.data.listeningDecade,
            }}
          />
        )}
        {hasTasteMatch && <ChatsLink unread={tasteUnread} />}
      </section>

      <div className="grid gap-4">
        {needsReupload && <Reupload />}
        {/* Re-uploading also offers the top 5, so one card is enough. */}
        {!needsReupload && !taste.loading && !taste.profile && <TasteLink />}
        <NameSettings uid={uid} card={c} />
        <StartOver />
        <TipLink variant="card" />
      </div>
    </Page>
  );
}

/** Highlighted until the user saves a taste profile (then it's hidden). */
function TasteLink() {
  return (
    <Link
      to="/taste"
      className="mb-4 block rounded-2xl border border-primary bg-card/70 p-4 text-sm shadow-[0_0_24px_-6px] shadow-primary/60 backdrop-blur focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="flex items-center gap-2 font-semibold">
        <Badge className="rounded-full">
          <Sparkles /> {t.taste.badge}
        </Badge>
        {t.taste.entry}
      </span>
      <span className="mt-1 block text-muted-foreground">{t.taste.entryBody}</span>
      <span className="mt-3 inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground">
        {t.taste.entryCta}
      </span>
    </Link>
  );
}

/** Shown once there is at least one match to open. */
function ChatsLink({ unread }: { unread: boolean }) {
  return (
    <Link
      to="/chat"
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        "mt-3 h-12 w-full rounded-full font-bold",
      )}
    >
      <MessageCircle />
      {t.inbox.title}
      {unread && <UnreadDot />}
    </Link>
  );
}

function Conflict({ uid, pairKey }: { uid: string; pairKey: string }) {
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <Page center>
      <h1 className="text-3xl font-black">{t.me.conflictTitle}</h1>
      <p className="mt-3 text-muted-foreground">{t.me.conflictBody}</p>
      {sent ? (
        <p className="mt-6 text-primary">{t.me.reportThanks}</p>
      ) : (
        <div className="mt-6 grid w-full gap-3">
          <Textarea
            placeholder={t.me.reportPlaceholder}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            onClick={async () => {
              try {
                await reportRoom(pairRoom(pairKey), uid, reason || "conflict: seat taken");
                setSent(true);
              } catch {
                toast.error(t.me.sendFailed);
              }
            }}
          >
            {t.me.reportIt}
          </Button>
        </div>
      )}
      <div className="mt-6 w-full">
        <StartOver />
      </div>
    </Page>
  );
}

/** Matching moved to one exact row per twin pair at this time. Older waiting cards aren't found
 *  by new twins' cards: they must update once (MustUpdate), which saves a twin profile the
 *  server can match. */
const ONE_ROW_LIVE_MS = Date.parse("2026-12-02T22:18:00Z");
const needsReentry = (createdAt?: { toMillis(): number } | null) =>
  !!createdAt && createdAt.toMillis() < ONE_ROW_LIVE_MS;

/** Blocks the waiting screen for cards from before the one-row change until they're updated. */
function MustUpdate() {
  return (
    <Page center>
      <div className="w-full rounded-3xl border-2 border-lime-300 bg-card/80 p-6 shadow-[0_0_32px_-6px] shadow-lime-300/60 backdrop-blur">
        <p className="font-mono text-sm font-semibold text-lime-300">{t.me.updateLabel}</p>
        <h1 className="mt-3 text-3xl font-black text-balance">{t.me.reenterTitle}</h1>
        <p className="mt-3 text-muted-foreground">{t.me.reenterBody}</p>
        <Link
          to="/submit?upgrade"
          onClick={() => track("reupload_opened", { forced: true })}
          className={cn(buttonVariants({ size: "lg" }), "mt-6 h-12 w-full rounded-full font-bold")}
        >
          {t.me.reenter}
        </Link>
      </div>
    </Page>
  );
}

/**
 * Cards from before server-side matching: re-adding the slides saves them to twinProfiles, where
 * the server matches with typo, age and city tolerance (and then drops the card's old age hashes).
 */
function Reupload() {
  return (
    <div className="rounded-2xl border-2 border-lime-300 bg-card/70 p-4 text-sm shadow-[0_0_24px_-6px] shadow-lime-300/60 backdrop-blur">
      <p className="font-mono text-xs font-semibold text-lime-300">{t.me.updateLabel}</p>
      <p className="mt-1 font-semibold">{t.onboard.nudgeTitle}</p>
      <p className="mt-1 text-muted-foreground">{t.onboard.nudgeBody}</p>
      <Link
        to="/submit?upgrade"
        onClick={() => track("reupload_opened")}
        className={cn(buttonVariants({ size: "sm" }), "mt-3")}
      >
        {t.onboard.nudgeCta}
      </Link>
    </div>
  );
}

/** Delete my waiting card so I can enter it again (typo fixes, or moving to the new match key). */
function StartOver() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="rounded-2xl border border-border bg-card/70 p-4 text-sm backdrop-blur">
        <p className="font-semibold">{t.me.mistakeTitle}</p>
        <p className="mt-1 text-muted-foreground">{t.me.mistakeBody}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setOpen(true)}>
          {t.me.startOver}
        </Button>
      </div>
      <StartOverDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

function StartOverDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await startOver();
      track("start_over");
      void navigate("/submit", { replace: true });
    } catch (e) {
      setBusy(false);
      onOpenChange(false);
      if (e instanceof AlreadyMatchedError) toast.success(t.me.twinFound);
      else toast.error(t.me.startOverFailed);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.me.startOverTitle}</DialogTitle>
          <DialogDescription>{t.me.startOverBody}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {t.me.keepCard}
          </Button>
          <Button disabled={busy} onClick={go}>
            {busy ? t.common.deleting : t.me.deleteAndStart}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** On the matched screen: the twin is the headline, taste chats a second, quieter line. */
function TasteMatchesNote({ count, unread }: { count: number; unread: boolean }) {
  return (
    <Link
      to="/chat"
      className="mt-3 flex items-center justify-center gap-2 rounded-full border border-primary/40 px-4 py-3 text-sm font-semibold hover:border-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary"
    >
      <Sparkles className="size-4 text-primary" aria-hidden="true" />
      {t.me.tasteMatches(count)}
      {unread && <UnreadDot />}
    </Link>
  );
}
