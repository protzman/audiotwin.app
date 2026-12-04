/**
 * DEV-ONLY preview scenarios: fake chat states to click through on localhost (`?preview`).
 * Nothing here touches Firebase; it seeds the in-browser preview database.
 */
import { Timestamp } from "firebase/firestore";
import {
  ME,
  TWIN,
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
      ["g1-a", "a group chat for Siamese fans. all four of us. the entire fanbase", 300],
      ["g1-b", "my Wrapped said top 0.1% of Siamese listeners. I think that was just us", 297],
      ["g1-c", "I played Chemistry at a party and someone asked if I made it", 290],
      [ME, "Sarah Klang being in here too is so specific it feels like a setup", 285],
      ["g1-a", "Sarah Klang is the soundtrack to every dramatic walk home I had this year", 40],
      ["g1-b", "nobody at my work has heard of either of them. we're a secret society now", 12],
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
    ["one-a", "the SAME five?? different order but still", 80],
    [ME, "statistically there are two of us and we found each other", 79],
    ["one-a", "Exit Wounds came out in June and I'm still not okay", 76],
    [
      "one-a",
      "and Spacey Jane is touring Australia this weekend. we're both on the wrong continent",
      75,
    ],
    [ME, "also Maja Francis at #4 is criminally underrated", 74],
  ]),
};

/** The twin chat (Washington, D.C. ↔ Gent, matched on oskar med k + Groundation). */
const twinThread = (twin: string) =>
  thread([
    [twin, "ok so you're the other person on earth with oskar med k AND Groundation", 240],
    [ME, "melodic techno and roots reggae. the venn diagram was supposed to be empty", 236],
    [twin, "my friends genuinely think I made you up", 233],
    [
      ME,
      "Spotify said my top genre is EDM and then showed me a reggae band. it's confused too",
      230,
    ],
    [twin, "also you're 6 hours behind Gent so we're never awake at the same time 😭", 6],
    [twin, "wait. do you also listen to oskar med k at 2am or is that just me", 3],
  ]);

const CARD: CardInput = {
  artistA: "oskar med k",
  artistB: "Groundation",
  listeningDecade: 20,
  topGenre: "EDM",
  selfAge: 29,
  selfStarSign: "scorpio",
  selfCity: { id: 4140963, name: "Washington, D.C.", cc: "US", lat: 38.9, lng: -77.04 },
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
  } else {
    const pairKey = await previewDemoMatch();
    previewSeed({}, { [`pairs/${pairKey}`]: twinThread(TWIN) });
  }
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
