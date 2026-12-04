/**
 * DEV-ONLY preview scenarios: fake chat states to click through on localhost (`?preview`).
 * Nothing here touches Firebase; it seeds the in-browser preview database.
 */
import { Timestamp } from "firebase/firestore";
import {
  ME,
  previewDemoMatch,
  previewHoldJoin,
  previewReset,
  previewSeed,
  previewSignIn,
  previewSubmit,
} from "./preview";
import type { TasteMatchDoc } from "./taste/types";
import type { CardInput } from "./match/schema";

export const SCENARIOS = {
  waiting: "Twin waiting",
  waitingGroups: "Twin waiting + 2 groups",
  looking: "Twin + taste looking",
  groups: "Twin + 3 groups, no 1:1",
  full: "Everything matched",
} as const;
export type Scenario = keyof typeof SCENARIOS;

const MY_ARTISTS = ["Sarah Klang", "Ares", "Siamese", "Maja Francis", "Spacey Jane"];
const MY_SONGS = [
  { title: "Forever Is Not That Long", artists: ["Jelly Crystal", "Nicole Sabouné"] },
  { title: "Chemistry", artists: ["Siamese"] },
  { title: "Cherry Blossom", artists: ["Empire Of The Sun"] },
  { title: "Happy Ending", artists: ["Jelly Crystal", "Alice Boman"] },
  { title: "Predator", artists: ["Siamese"] },
];

const minutesAgo = (m: number) => Timestamp.fromMillis(Date.now() - m * 60_000);

type Msg = { id: string; senderId: string; body: string; createdAt: Timestamp; pending: boolean };
const thread = (lines: [string, string, number][]): Msg[] =>
  lines.map(([senderId, body, ago], i) => ({
    id: `seed-${i}-${senderId}`,
    senderId,
    body,
    createdAt: minutesAgo(ago),
    pending: false,
  }));

function match(
  kind: TasteMatchDoc["kind"],
  aliases: Record<string, string>,
  shared: string[],
  ago: number,
): TasteMatchDoc {
  const members = Object.keys(aliases);
  return {
    kind,
    members,
    left: [],
    aliases,
    shared,
    status: "active",
    open: kind === "group" && members.length < 5,
    createdAt: minutesAgo(ago),
  };
}

const groups: { id: string; doc: TasteMatchDoc; msgs: Msg[] }[] = [
  {
    id: "preview-group-1",
    doc: match(
      "group",
      { [ME]: "You", "g1-a": "Vinyl Fox", "g1-b": "Midnight Owl", "g1-c": "Lunar Moth" },
      ["Siamese", "Sarah Klang"],
      600,
    ),
    msgs: thread([
      ["g1-a", "ok a Siamese group chat is the last thing I expected today", 300],
      ["g1-b", "Chemistry has been on repeat since March honestly", 296],
      ["g1-c", "has anyone seen them live? thinking about the Copenhagen show", 290],
      [ME, "not yet but Elements live would be unreal", 285],
      ["g1-a", "also Sarah Klang fans?? where have you all been", 40],
    ]),
  },
  {
    id: "preview-group-2",
    doc: match(
      "group",
      {
        [ME]: "You",
        "g2-a": "Velvet Lynx",
        "g2-b": "Echo Heron",
        "g2-c": "Static Wren",
        "g2-d": "Cosmic Finch",
      },
      ["Jelly Crystal", "Alice Boman"],
      1500,
    ),
    msgs: thread([
      ["g2-a", "Happy Ending is a perfect song and I will not be taking questions", 1400],
      ["g2-b", "the Alice Boman verse!!", 1395],
      ["g2-d", "making a shared playlist, drop your top 3 Jelly Crystal tracks", 200],
    ]),
  },
  {
    id: "preview-group-3",
    doc: match(
      "group",
      { [ME]: "You", "g3-a": "Olive Crane", "g3-b": "Slate Otter" },
      ["Maja Francis", "Ares"],
      30,
    ),
    msgs: [],
  },
];

const one = {
  id: "preview-one",
  doc: match("one", { [ME]: "You", "one-a": "Golden Hare" }, MY_ARTISTS, 90),
  msgs: thread([
    ["one-a", "the SAME five?? in a different order but still", 80],
    [ME, "Maja Francis at #4 is criminally underrated", 78],
  ]),
};

const CARD: CardInput = {
  artistA: "oskar med k",
  artistB: "Groundation",
  listeningDecade: 20,
  topGenre: "EDM",
  selfAge: 29,
  selfStarSign: "scorpio",
  selfCity: { id: 4758390, name: "Falls Church", cc: "US", lat: 38.88, lng: -77.17 },
  twinAge: 34,
  twinStarSign: "capricorn",
  twinCity: { id: 2797656, name: "Gent", cc: "BE", lat: 51.05, lng: 3.72 },
};

export async function previewScenario(s: Scenario) {
  if (s === "waiting" || s === "waitingGroups") {
    previewReset();
    previewSignIn();
    await previewSubmit(CARD);
    previewHoldJoin();
    if (s === "waiting") return;
  } else await previewDemoMatch();
  const withOne = s === "full";
  const withGroups = s === "groups" || s === "full" || s === "waitingGroups";
  const groupList = s === "waitingGroups" ? groups.slice(0, 2) : groups;
  previewSeed(
    {
      [`tasteProfiles/${ME}`]: {
        topArtists: MY_ARTISTS,
        songs: MY_SONGS,
        exactKey: "preview",
        wantOne: true,
        wantGroups: true,
        createdAt: minutesAgo(2000),
        oneMatchId: withOne ? one.id : null,
        groupIds: withGroups ? groupList.map((g) => g.id) : [],
      },
      ...(withOne ? { [`tasteMatches/${one.id}`]: one.doc } : {}),
      ...(withGroups
        ? Object.fromEntries(groupList.map((g) => [`tasteMatches/${g.id}`, g.doc]))
        : {}),
    },
    {
      ...(withOne ? { [`tasteMatches/${one.id}`]: one.msgs } : {}),
      ...(withGroups
        ? Object.fromEntries(groupList.map((g) => [`tasteMatches/${g.id}`, g.msgs]))
        : {}),
    },
  );
}
