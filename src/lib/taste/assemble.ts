/**
 * Pure helpers the matching function uses to build match documents. No Firestore here, so they
 * are unit-tested alongside the scorer and bundled into functions/.
 */
import { artistKey } from "../match/pairKey";
import { artistSet, isMainstream, songKey, weight, type Counts, type TasteProfile } from "./score";

/** Artist keys (top artists ∪ song artists) and song keys a profile contributes to the counts. */
export function profileKeys(p: TasteProfile) {
  return {
    artistKeys: [...artistSet(p).keys()],
    songKeys: [
      ...new Set(p.songs.map((s) => songKey(s.title, s.artists)).filter((k) => !k.startsWith("|"))),
    ],
  };
}

/**
 * The artists a match is "about", for the chat header: shared by the most members, rarest first,
 * mainstream last. Display spelling comes from the first member who has it.
 */
export function sharedArtists(members: readonly TasteProfile[], counts: Counts, max = 3): string[] {
  const seen = new Map<string, { name: string; members: number }>();
  for (const p of members) {
    const names = [...p.topArtists, ...p.songs.flatMap((s) => s.artists)];
    const mine = new Set<string>();
    for (const name of names) {
      const key = artistKey(name);
      if (!key || mine.has(key)) continue;
      mine.add(key);
      const e = seen.get(key) ?? { name: name.trim(), members: 0 };
      e.members++;
      seen.set(key, e);
    }
  }
  const artistCount = (key: string) => {
    const c = counts.artists;
    return (c instanceof Map ? c.get(key) : (c as Record<string, number>)[key]) ?? 0;
  };
  return [...seen.entries()]
    .filter(([, e]) => e.members >= 2)
    .sort(([ka, a], [kb, b]) => {
      const main = Number(isMainstream(ka, counts)) - Number(isMainstream(kb, counts));
      if (main) return main;
      if (b.members !== a.members) return b.members - a.members;
      return (
        weight(artistCount(kb), counts.profiles) - weight(artistCount(ka), counts.profiles) ||
        ka.localeCompare(kb)
      );
    })
    .slice(0, max)
    .map(([, e]) => e.name);
}

// No color words: each member is drawn in their own chat color, and "Amber Owl" in blue reads wrong.
const ADJECTIVES = [
  "Midnight",
  "Velvet",
  "Lunar",
  "Mellow",
  "Static",
  "Analog",
  "Vinyl",
  "Encore",
  "Echo",
  "Hazy",
  "Cosmic",
  "Electric",
  "Acoustic",
  "Drowsy",
  "Restless",
  "Lo-fi",
];
const ANIMALS = [
  "Fox",
  "Owl",
  "Moth",
  "Lynx",
  "Heron",
  "Wren",
  "Finch",
  "Crane",
  "Otter",
  "Hare",
  "Raven",
  "Seal",
  "Koi",
  "Badger",
  "Swift",
  "Gecko",
];

/** Anonymous names like "Vinyl Fox", unique within the match; existing names are kept. */
export function makeAliases(
  uids: readonly string[],
  existing: Record<string, string> = {},
  random: () => number = Math.random,
): Record<string, string> {
  const out = { ...existing };
  const used = new Set(Object.values(out));
  for (const uid of uids) {
    if (out[uid]) continue;
    for (let tries = 0; ; tries++) {
      const name = `${ADJECTIVES[Math.floor(random() * ADJECTIVES.length)]} ${ANIMALS[Math.floor(random() * ANIMALS.length)]}`;
      if (!used.has(name) || tries > 50) {
        out[uid] = used.has(name) ? `${name} ${tries}` : name;
        used.add(out[uid]);
        break;
      }
    }
  }
  return out;
}
