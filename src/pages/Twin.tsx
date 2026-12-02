import { useParams } from "react-router";
import Page from "@/components/Page";
import ChatRoom from "@/components/chat/ChatRoom";
import AdSlot from "@/components/ads/AdSlot";
import NameSettings from "@/components/NameSettings";
import TipLink from "@/components/TipLink";
import NotFound from "@/pages/NotFound";
import { useAuth } from "@/lib/auth";
import { AD_SLOTS } from "@/lib/ads";
import { usePair, useUserCard } from "@/lib/live";
import { PAIR_ID_RE } from "@/lib/match/pairKey";

export default function Twin() {
  const { pairKey } = useParams();
  const { user } = useAuth();
  const uid = user!.uid;
  const validKey = !!pairKey && PAIR_ID_RE.test(pairKey);

  // The rules reject reads by non-members, which surfaces here as an error → 404.
  const pair = usePair(validKey ? pairKey : null);
  const me = useUserCard(uid);
  const twinUid = pair.data
    ? pair.data.memberA === uid
      ? pair.data.memberB
      : pair.data.memberA
    : null;
  const twin = useUserCard(twinUid);

  if (!validKey || pair.error || (!pair.loading && !pair.data))
    return <NotFound message="This chat doesn't exist, or it isn't yours." />;
  if (pair.loading || me.loading || !pair.data || !me.data) return <Page center>Loading…</Page>;

  const p = pair.data;
  const twinName =
    twin.data?.revealName && twin.data.displayName ? twin.data.displayName : "Your Audio Twin";

  return (
    <Page bare wide map={{ state: "connected", self: me.data.selfGeo, twin: me.data.twinGeo }}>
      <div className="grid h-[calc(100dvh-3.5rem)] min-h-0 gap-4 md:grid-cols-[1fr_20rem] md:pb-4">
        <div className="flex min-h-0 flex-col">
          <div className="py-3">
            <p className="font-mono text-[11px] tracking-[0.2em] text-primary uppercase">
              {me.data.selfGeo.name} ⟷ {me.data.twinGeo.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {p.artistA} → {p.artistB} · {p.listeningDecade}s · {p.topGenre}
            </p>
          </div>
          <ChatRoom pairKey={pairKey!} uid={uid} twinName={twinName} status={p.status} />
        </div>
        <aside className="hidden content-start gap-4 py-3 md:grid">
          <NameSettings uid={uid} card={me.data} />
          <AdSlot slot={AD_SLOTS.chat} />
          <TipLink variant="card" />
        </aside>
      </div>
    </Page>
  );
}
