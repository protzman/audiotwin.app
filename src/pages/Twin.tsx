import { useParams } from "react-router";
import Page from "@/components/Page";
import Connecting from "@/components/Connecting";
import ChatRoom from "@/components/chat/ChatRoom";
import NameSettings from "@/components/NameSettings";
import TipLink from "@/components/TipLink";
import NotFound from "@/pages/NotFound";
import { useAuth } from "@/lib/auth";
import { usePair, useUserCard } from "@/lib/live";
import { PAIR_ID_RE } from "@/lib/match/pairKey";
import { t } from "@/lib/i18n";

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
    return <NotFound message={t.notFound.chat} />;
  if (pair.loading || me.loading || !pair.data || !me.data) return <Connecting />;

  const p = pair.data;
  const twinName =
    twin.data?.revealName && twin.data.displayName ? twin.data.displayName : t.chat.yourTwin;

  return (
    <Page bare wide map={{ state: "connected", self: me.data.selfGeo, twin: me.data.twinGeo }}>
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-4 md:grid-cols-[1fr_20rem] md:pb-4">
        <div className="flex min-h-0 flex-col md:pt-3">
          <ChatRoom pairKey={pairKey!} uid={uid} twinName={twinName} status={p.status} />
        </div>
        <aside className="hidden content-start gap-4 py-3 md:grid">
          <NameSettings uid={uid} card={me.data} />
          <TipLink variant="card" />
        </aside>
      </div>
    </Page>
  );
}
