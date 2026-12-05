/**
 * DEV-ONLY preview mode: an in-browser fake of Auth + Firestore so every screen can be
 * clicked through without a Firebase project. Enable with `?preview`, disable with `?preview=off`.
 * `import.meta.env.DEV` is false in production builds, so all of this is dead code there.
 */
import { Timestamp } from "firebase/firestore";
import { computeV6Key } from "./match/pairKey";
import { citySchema, type CardInput } from "./match/schema";
import type { MessageDoc, PairDoc, UserDoc } from "./match/types";

export { PREVIEW } from "./previewFlag";

export const ME = "preview-me";
export const TWIN = "preview-twin";
const KEY = "preview-state";

type Msg = MessageDoc & { id: string; pending: boolean };
type State = {
  signedIn: boolean;
  docs: Record<string, unknown>;
  messages: Record<string, Msg[]>;
};

// Timestamps are stored as millis in sessionStorage and revived on read.
const revive = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(revive);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("__ts" in o) return Timestamp.fromMillis(o.__ts as number);
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, revive(x)]));
  }
  return v;
};
const replacer = (_k: string, v: unknown) =>
  v && typeof v === "object" && "seconds" in v && "nanoseconds" in v
    ? {
        __ts:
          (v as { seconds: number; nanoseconds: number }).seconds * 1000 +
          Math.floor((v as { nanoseconds: number }).nanoseconds / 1e6),
      }
    : v;

let state: State = (() => {
  try {
    const s = sessionStorage.getItem(KEY);
    if (s) return revive(JSON.parse(s)) as State;
  } catch {
    /* fall through */
  }
  return { signedIn: false, docs: {}, messages: {} };
})();

const listeners = new Set<() => void>();
function commit(next: Partial<State>) {
  state = { ...state, ...next };
  sessionStorage.setItem(KEY, JSON.stringify(state, replacer));
  listeners.forEach((l) => l());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

// ---------- auth ----------
export const previewUser = () =>
  state.signedIn
    ? ({ uid: ME, email: "preview@gmail.com", displayName: "Preview" } as { uid: string })
    : null;
export const previewSignIn = () => commit({ signedIn: true });
export const previewSignOut = () => commit({ signedIn: false });
export function onPreviewAuth(cb: (u: { uid: string } | null) => void) {
  cb(previewUser());
  return subscribe(() => cb(previewUser()));
}

// ---------- documents ----------
export function onPreviewDoc(path: string, cb: (data: unknown, error?: Error) => void) {
  const emit = () => {
    // mimic the security rules: only members can read a pair or its people
    const pairKey = path.startsWith("pairs/") ? path.slice(6) : null;
    const pair = pairKey ? (state.docs[path] as PairDoc | undefined) : undefined;
    if (pair && pair.memberA !== ME && pair.memberB !== ME)
      return cb(null, new Error("permission-denied"));
    cb(state.docs[path] ?? null);
  };
  setTimeout(emit, 150);
  return subscribe(emit);
}

export function previewUpdate(path: string, patch: Record<string, unknown>) {
  commit({ docs: { ...state.docs, [path]: { ...(state.docs[path] as object), ...patch } } });
}

/** Create/delete document helpers for opt-in preview flows, with no Firestore writes. */
export function previewCreateDoc(path: string, data: Record<string, unknown>) {
  if (state.docs[path]) throw new Error("already-exists");
  commit({ docs: { ...state.docs, [path]: data } });
}

export function previewDeleteDoc(path: string) {
  const docs = { ...state.docs };
  delete docs[path];
  commit({ docs });
}

let joinTimer: ReturnType<typeof setTimeout> | undefined;

export async function previewSubmit(input: CardInput) {
  const pairKey = `${await computeV6Key(input)}-0`;
  const now = Timestamp.now();
  const selfGeo = citySchema.parse(input.selfCity);
  const twinGeo = citySchema.parse(input.twinCity);
  commit({
    docs: {
      ...state.docs,
      [`users/${ME}`]: {
        pairKey,
        role: "A",
        selfGeo,
        twinGeo,
        revealName: false,
        createdAt: now,
      } satisfies UserDoc,
      [`pairs/${pairKey}`]: {
        memberA: ME,
        memberB: null,
        aSelfGeo: selfGeo,
        aTwinGeo: twinGeo,
        artistA: input.artistA,
        artistB: input.artistB,
        listeningDecade: input.listeningDecade,
        topGenre: input.topGenre,
        status: "waiting",
        createdAt: now,
        joinedAt: null,
      } satisfies PairDoc,
    },
  });
  clearTimeout(joinTimer);
  joinTimer = setTimeout(previewTwinJoins, 8000);
  return { role: "A" as const, pairKey };
}

/** Keep a freshly submitted preview card waiting (no simulated twin). */
export function previewHoldJoin() {
  clearTimeout(joinTimer);
}

/** Simulate the twin locking in a mirrored card. */
export function previewTwinJoins() {
  const me = state.docs[`users/${ME}`] as UserDoc | undefined;
  if (!me || me.role !== "A") return;
  const pairPath = `pairs/${me.pairKey}`;
  const pair = state.docs[pairPath] as PairDoc;
  if (pair.memberB) return;
  commit({
    docs: {
      ...state.docs,
      [pairPath]: { ...pair, memberB: TWIN, status: "active", joinedAt: Timestamp.now() },
      [`users/${TWIN}`]: {
        pairKey: me.pairKey,
        role: "B",
        selfGeo: me.twinGeo,
        twinGeo: me.selfGeo,
        displayName: `Twin from ${me.twinGeo.name}`,
        revealName: true,
        createdAt: Timestamp.now(),
      } satisfies UserDoc,
    },
  });
}

export function previewConflict() {
  const me = state.docs[`users/${ME}`] as UserDoc | undefined;
  if (me) previewUpdate(`users/${ME}`, { role: "conflict" });
}

/** "Start over": drop my card, my waiting pair and my twin and taste profiles, keep me signed in. */
export function previewStartOver() {
  const me = state.docs[`users/${ME}`] as UserDoc | undefined;
  if (!me) return;
  const pair = state.docs[`pairs/${me.pairKey}`] as PairDoc | undefined;
  if (pair?.memberB) throw new Error("already-matched");
  clearTimeout(joinTimer);
  const docs = { ...state.docs };
  delete docs[`users/${ME}`];
  delete docs[`tasteProfiles/${ME}`];
  delete docs[`twinProfiles/${ME}`];
  if (pair?.memberA === ME) delete docs[`pairs/${me.pairKey}`];
  commit({ docs });
}

export function previewReset() {
  clearTimeout(joinTimer);
  commit({ signedIn: state.signedIn, docs: {}, messages: {} });
}

// ---------- chat ----------
const replies = [
  "NO WAY. hi!! 👋",
  "ok the fact that we both went from those two artists is wild",
  "what was your #1 song this year?",
  "lol same. I had it on repeat for like a month",
  "this app is so cursed and I love it",
];

export function onPreviewMessages(room: string, cb: (msgs: Msg[]) => void) {
  const emit = () => cb(state.messages[room] ?? []);
  setTimeout(emit, 150);
  return subscribe(emit);
}

type RoomDoc = { status: string; members?: string[]; left?: string[]; memberB?: string | null };
const roomOpen = (room: string) => {
  const r = state.docs[room] as RoomDoc | undefined;
  return r?.status === "active" && !r.left?.includes(ME);
};

let lastSent = 0;
export async function previewSend(room: string, body: string) {
  if (Date.now() - lastSent < 1000)
    throw Object.assign(new Error("rate"), { code: "permission-denied" });
  lastSent = Date.now();
  if (!roomOpen(room)) throw Object.assign(new Error("blocked"), { code: "permission-denied" });
  const id = crypto.randomUUID();
  const list = state.messages[room] ?? [];
  commit({
    messages: {
      ...state.messages,
      [room]: [...list, { id, senderId: ME, body, createdAt: Timestamp.now(), pending: true }],
    },
  });
  await new Promise((r) => setTimeout(r, 300));
  commit({
    messages: {
      ...state.messages,
      [room]: (state.messages[room] ?? []).map((m) => (m.id === id ? { ...m, pending: false } : m)),
    },
  });
  // Someone else answers: the twin, or a random other member of a taste match.
  const doc = state.docs[room] as RoomDoc;
  const others = doc.members
    ? doc.members.filter((u) => u !== ME && !doc.left?.includes(u))
    : [TWIN];
  const sender = others[Math.floor(Math.random() * others.length)];
  const theirs = (state.messages[room] ?? []).filter((m) => m.senderId !== ME).length;
  setTimeout(() => {
    if (!sender || !roomOpen(room)) return;
    commit({
      messages: {
        ...state.messages,
        [room]: [
          ...(state.messages[room] ?? []),
          {
            id: crypto.randomUUID(),
            senderId: sender,
            body: replies[theirs % replies.length],
            createdAt: Timestamp.now(),
            pending: false,
          },
        ],
      },
    });
  }, 1500);
}

/** Block the twin pair, or leave a taste match. */
export function previewLeave(room: string, uid: string) {
  const r = state.docs[room] as RoomDoc | undefined;
  if (!r) return;
  if (r.members) previewUpdate(room, { left: [...(r.left ?? []), uid] });
  else previewUpdate(room, { status: "blocked", blockedBy: uid });
}

/** DEV: skip the form — seed the Washington, D.C. ↔ Ghent demo card, match instantly, open the chat. */
export async function previewDemoMatch() {
  previewReset();
  previewSignIn();
  const { pairKey } = await previewSubmit({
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
  });
  clearTimeout(joinTimer);
  previewTwinJoins();
  return pairKey;
}

/** DEV: merge fake documents and chat messages into the preview database (scenarios). */
export function previewSeed(docs: Record<string, unknown>, messages: Record<string, Msg[]> = {}) {
  commit({ docs: { ...state.docs, ...docs }, messages: { ...state.messages, ...messages } });
}
