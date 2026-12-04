import type { PairDoc } from "@/lib/match/types";
import { activeMembers, type TasteMatchDoc } from "@/lib/taste/types";
import { t } from "@/lib/i18n";

export type ChatSlot = {
  id: string;
  kind: "twin" | "one" | "group";
  title: string;
  subtitle: string;
} & ({ state: "active"; href: string } | { state: "waiting" | "soon"; href?: never });

export type TasteMatchRef = { id: string; doc: TasteMatchDoc };

export type TasteState = {
  /** null = no taste profile yet. */
  profile: { wantOne: boolean; wantGroups: boolean } | null;
  one: TasteMatchRef | null;
  groups: TasteMatchRef[];
};

/** One source for the inbox rows: twin, Top-5 twin, then three group slots, always all five. */
export function buildChatSlots({
  uid,
  pair,
  twinSubtitle,
  taste = { profile: null, one: null, groups: [] },
}: {
  uid: string;
  pair: Pick<PairDoc, "memberA" | "memberB" | "status"> | null;
  twinSubtitle?: string;
  taste?: TasteState;
}): ChatSlot[] {
  const matched =
    !!pair?.memberB &&
    (pair.memberA === uid || pair.memberB === uid) &&
    (pair.status === "active" || pair.status === "blocked");

  const waitingFor = (want: boolean | undefined, looking: string) =>
    !taste.profile ? t.inbox.addTaste : want ? looking : t.inbox.notChosen;

  const matchSlot = (m: TasteMatchRef, kind: "one" | "group", title: string): ChatSlot => {
    const left = m.doc.left.includes(uid) || m.doc.status === "ended";
    const n = activeMembers(m.doc).length;
    return {
      id: m.id,
      kind,
      title,
      state: "active",
      href: `/chat/${m.id}`,
      subtitle: left
        ? kind === "group"
          ? t.inbox.leftGroup
          : t.chat.blockedToast
        : kind === "group"
          ? `${m.doc.shared.join(", ")} · ${t.inbox.people(n)}`
          : m.doc.shared.join(", "),
    };
  };

  return [
    {
      id: "twin",
      kind: "twin",
      title: t.inbox.twin,
      ...(matched
        ? {
            state: "active" as const,
            href: "/chat/twin",
            subtitle:
              pair.status === "blocked"
                ? t.chat.blockedToast
                : twinSubtitle || t.inbox.openConversation,
          }
        : { state: "waiting" as const, subtitle: t.inbox.waitingTwin }),
    },
    taste.one
      ? matchSlot(taste.one, "one", t.inbox.topFive)
      : {
          id: "one",
          kind: "one",
          title: t.inbox.topFive,
          state: "waiting",
          subtitle: waitingFor(taste.profile?.wantOne, t.inbox.lookingOne),
        },
    ...[0, 1, 2].map((i): ChatSlot => {
      const g = taste.groups[i];
      if (g) return matchSlot(g, "group", t.inbox.group(i + 1));
      return {
        id: `group-${i + 1}`,
        kind: "group",
        title: t.inbox.group(i + 1),
        state: "waiting",
        subtitle: waitingFor(taste.profile?.wantGroups, t.inbox.lookingGroup),
      };
    }),
  ];
}
