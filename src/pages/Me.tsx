import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import Page from "@/components/Page";
import AdSlot from "@/components/ads/AdSlot";
import NameSettings from "@/components/NameSettings";
import TipLink from "@/components/TipLink";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/auth";
import { AD_SLOTS } from "@/lib/ads";
import { reportPair } from "@/lib/chat";
import { track } from "@/lib/firebase";
import { usePair, useUserCard } from "@/lib/live";

async function share(text: string) {
  const data = { title: "AudioTwin", text, url: "https://audiotwin.app" };
  track("share");
  try {
    if (navigator.share) return await navigator.share(data);
    await navigator.clipboard.writeText(`${text} https://audiotwin.app`);
    toast.success("Copied — paste it anywhere");
  } catch {
    /* user cancelled */
  }
}

export default function Me() {
  const { user } = useAuth();
  const uid = user!.uid;
  const card = useUserCard(uid);
  const isMember = card.data && card.data.role !== "conflict";
  const pair = usePair(isMember ? card.data!.pairKey : null);
  const navigate = useNavigate();

  const pairKey = card.data?.pairKey;
  const connected = !!pair.data?.memberB;
  useEffect(() => {
    if (connected && pairKey) {
      if (pair.data?.memberA === uid) track("matched");
      void navigate(`/twin/${pairKey}`, { replace: true });
    }
  }, [connected, pairKey, navigate, pair.data?.memberA, uid]);

  if (card.loading) return <Page center>Loading…</Page>;
  if (!card.data) return <Navigate to="/submit" replace />;

  const c = card.data;
  if (c.role === "conflict") return <Conflict uid={uid} pairKey={c.pairKey} />;

  return (
    <Page map={{ state: "waiting", self: c.selfGeo, twin: c.twinGeo }}>
      <section className="flex min-h-[55dvh] flex-col justify-end pb-6">
        <p className="font-mono text-xs tracking-[0.25em] text-primary uppercase">
          Card locked · waiting
        </p>
        <h1 className="mt-3 text-4xl leading-tight font-black text-balance">
          Your twin in {c.twinGeo.name} hasn't shown up yet.
        </h1>
        <p className="mt-3 text-muted-foreground">
          Leave this page whenever — the moment they lock in a matching card, your chat opens.
          Sharing AudioTwin is the fastest way to get them here.
        </p>
        <Button
          size="lg"
          className="mt-6 h-12 rounded-full font-bold"
          onClick={() => share(`Looking for my Spotify Audio Twin in ${c.twinGeo.name} 👀`)}
        >
          <Share2 /> Help them find me
        </Button>
      </section>

      <div className="grid gap-4">
        <AdSlot slot={AD_SLOTS.waiting} />
        <TipLink variant="card" />
        <NameSettings uid={uid} card={c} />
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
        twin, tell us — we review every report.
      </p>
      {sent ? (
        <p className="mt-6 text-primary">Thanks — we'll take a look.</p>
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
    </Page>
  );
}
