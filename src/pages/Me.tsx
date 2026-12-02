import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import Connecting from "@/components/Connecting";
import { toast } from "sonner";
import Page from "@/components/Page";
import NameSettings from "@/components/NameSettings";
import TipLink from "@/components/TipLink";
import { Button } from "@/components/ui/button";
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
import { reportPair } from "@/lib/chat";
import { track } from "@/lib/analytics";
import { usePair, useUserCard } from "@/lib/live";
import ShareDrawer from "@/components/ShareDrawer";
import { Share2 } from "lucide-react";

export default function Me() {
  const { user } = useAuth();
  const uid = user!.uid;
  const card = useUserCard(uid);
  const isMember = card.data && card.data.role !== "conflict";
  const pair = usePair(isMember ? card.data!.pairKey : null);
  const navigate = useNavigate();

  const pairKey = card.data?.pairKey;
  const twinUid = pair.data
    ? pair.data.memberA === uid
      ? pair.data.memberB
      : pair.data.memberA
    : null;
  const connected = !!pair.data?.memberB;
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
  // First visit after a match shows the reveal screen; after that, go straight to the chat.
  const alreadySeen = connected && !!pairKey && localStorage.getItem(seenKey) === "1";
  useEffect(() => {
    if (alreadySeen) void navigate(`/twin/${pairKey}`, { replace: true });
  }, [alreadySeen, pairKey, navigate]);
  useEffect(() => {
    if (connected && !alreadySeen) track("matched");
  }, [connected, alreadySeen]);

  if (card.loading) return <Connecting />;
  if (!card.data) return <Navigate to="/submit" replace />;

  const c = card.data;
  if (c.role === "conflict") return <Conflict uid={uid} pairKey={c.pairKey} />;
  if (alreadySeen)
    return (
      <Page center map="keep">
        Opening your chat…
      </Page>
    );

  if (connected) {
    const revealed = twin.data?.revealName ? twin.data.displayName : undefined;
    return (
      <Page map={{ state: "connected", self: c.selfGeo, twin: c.twinGeo }}>
        <section className="flex min-h-[55dvh] flex-col justify-end pb-6">
          <p className="font-mono text-sm font-semibold text-primary">
            It's a match · {c.selfGeo.name} ⟷ {c.twinGeo.name}
          </p>
          <h1 className="mt-3 text-4xl leading-tight font-black text-balance">
            {revealed ? `${revealed} is here.` : `Your Audio Twin from ${c.twinGeo.name} is here.`}
          </h1>
          <p className="mt-3 text-muted-foreground">
            Your twin locked in a matching card. Say hi! You can stay anonymous as long as you like.
          </p>
          <Button
            size="lg"
            className="mt-6 h-12 rounded-full font-bold"
            onClick={() => {
              localStorage.setItem(seenKey, "1");
              void navigate(`/twin/${c.pairKey}`);
            }}
          >
            View chat
          </Button>
        </section>
        <NameSettings uid={uid} card={c} />
      </Page>
    );
  }

  if (needsReentry(c.createdAt)) return <Reenter />;

  return (
    <Page map={{ state: "waiting", self: c.selfGeo, twin: c.twinGeo }}>
      <section className="flex min-h-[55dvh] flex-col justify-end pb-6">
        <p className="font-mono text-sm font-semibold text-primary">Card locked · waiting</p>
        <h1 className="mt-3 text-4xl leading-tight font-black text-balance">
          Your twin in {c.twinGeo.name} hasn't shown up yet.
        </h1>
        <p className="mt-3 text-muted-foreground">
          You can leave this page. Your chat opens as soon as they lock in a matching card.
        </p>
        {pair.data && (
          <Button
            size="lg"
            className="mt-6 h-12 rounded-full font-bold"
            onClick={() => setSharing(true)}
          >
            <Share2 /> Tell your friends
          </Button>
        )}
      </section>
      {pair.data && (
        <ShareDrawer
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

      <div className="grid gap-4">
        <NameSettings uid={uid} card={c} />
        <StartOver />
        <TipLink variant="card" />
      </div>
    </Page>
  );
}

function Conflict({ uid, pairKey }: { uid: string; pairKey: string }) {
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <Page center>
      <h1 className="text-3xl font-black">Your twin's seat is taken.</h1>
      <p className="mt-3 text-muted-foreground">
        Someone already matched with a card identical to yours. If you think they're not the real
        twin, tell us. We review every report.
      </p>
      {sent ? (
        <p className="mt-6 text-primary">Thanks, we'll take a look.</p>
      ) : (
        <div className="mt-6 grid w-full gap-3">
          <Textarea
            placeholder="Anything we should know? (optional)"
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            onClick={async () => {
              try {
                await reportPair(pairKey, uid, reason || "conflict: seat taken");
                setSent(true);
              } catch {
                toast.error("Couldn't send. Try again.");
              }
            }}
          >
            Report it
          </Button>
        </div>
      )}
      <div className="mt-6 w-full">
        <StartOver />
      </div>
    </Page>
  );
}

/** Matching moved to one exact row per twin pair (no age or old-format variations) at this
 *  time. Waiting cards from before it must be entered again so new twins land on the same row. */
const ONE_ROW_LIVE_MS = Date.parse("2026-12-02T22:18:00Z");
const needsReentry = (createdAt?: { toMillis(): number } | null) =>
  !!createdAt && createdAt.toMillis() < ONE_ROW_LIVE_MS;

/** Blocks the waiting screen for older cards until they're entered again. */
function Reenter() {
  const [open, setOpen] = useState(false);
  return (
    <Page center>
      <p className="font-mono text-sm font-semibold text-primary">Matching update</p>
      <h1 className="mt-3 text-3xl font-black text-balance">Please enter your card again.</h1>
      <p className="mt-3 text-muted-foreground">
        We made matching simpler and more exact, so your twin can find you right away. Re-enter your
        card once to keep waiting for them. Use your age on Dec 2, even if you've had a birthday
        since.
      </p>
      <Button
        size="lg"
        className="mt-6 h-12 w-full rounded-full font-bold"
        onClick={() => setOpen(true)}
      >
        Re-enter my card
      </Button>
      <StartOverDialog open={open} onOpenChange={setOpen} />
    </Page>
  );
}

/** Delete my waiting card so I can enter it again (typo fixes, or moving to the new match key). */
function StartOver() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="rounded-2xl border border-border bg-card/70 p-4 text-sm backdrop-blur">
        <p className="font-semibold">Made a mistake on your card?</p>
        <p className="mt-1 text-muted-foreground">
          Start over to enter it again. Your account stays, only your card is removed.
        </p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setOpen(true)}>
          Start over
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
      if (e instanceof AlreadyMatchedError) toast.success("Your twin just found you!");
      else toast.error("Couldn't start over. Check your connection and try again.");
    }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start over?</DialogTitle>
          <DialogDescription>
            Your current card is deleted and you'll fill it in again. If your twin hasn't joined
            yet, you won't lose them. They'll find your new card as long as it matches their slide.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Keep my card
          </Button>
          <Button disabled={busy} onClick={go}>
            {busy ? "Deleting…" : "Delete and start over"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
