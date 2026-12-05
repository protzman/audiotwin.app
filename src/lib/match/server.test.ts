import { describe, expect, it } from "vite-plus/test";
import type { City } from "./schema";
import {
  artistsMatch,
  editDistance,
  twinArtistKeys,
  twinCompatible,
  type TwinProfile,
} from "./server";

const fallsChurch: City = { id: 4758390, name: "Falls Church", cc: "US", lat: 38.88, lng: -77.17 };
const washington: City = { id: 4140963, name: "Washington", cc: "US", lat: 38.9, lng: -77.04 };
const seattle: City = { id: 5809844, name: "Seattle", cc: "US", lat: 47.61, lng: -122.33 };
const ghent: City = { id: 2797656, name: "Gent", cc: "BE", lat: 51.05, lng: 3.72 };
const lille: City = { id: 2998324, name: "Lille", cc: "FR", lat: 50.63, lng: 3.06 };

// Me: 29, Leo, in Falls Church. My slide: twin is 31, Pisces, close to Gent.
const me: TwinProfile = {
  artistA: "oskar med k",
  artistB: "Groundation",
  listeningDecade: 20,
  topGenre: "Reggae",
  selfAge: 29,
  selfStarSign: "leo",
  selfCity: fallsChurch,
  twinAge: 31,
  twinStarSign: "pisces",
  twinCity: ghent,
};
// My twin: their slide labels me "Washington" and lists the artists the other way round.
const twin: TwinProfile = {
  artistA: "Groundation",
  artistB: "Oskar Med K",
  listeningDecade: 20,
  topGenre: "",
  selfAge: 31,
  selfStarSign: "pisces",
  selfCity: ghent,
  twinAge: 29,
  twinStarSign: "leo",
  twinCity: washington,
};

describe("editDistance", () => {
  it("counts edits and neighbour swaps", () => {
    expect(editDistance("groundation", "groundation")).toBe(0);
    expect(editDistance("groundation", "grounation")).toBe(1);
    expect(editDistance("groundation", "grounadtion")).toBe(1);
    expect(editDistance("kitten", "sitting")).toBe(3);
  });
});

describe("twinArtistKeys", () => {
  it("is sorted taste keys, so both twins store the same", () => {
    expect(twinArtistKeys(me)).toEqual(twinArtistKeys(twin));
    expect(twinArtistKeys(me)).toEqual(["groundation", "oskarmedk"]);
  });
});

describe("artistsMatch", () => {
  it("allows one small typo when the other artist is exact", () => {
    expect(artistsMatch(me, { artistA: "Groundaton", artistB: "oskar med k" })).toBe(true);
  });
  it("never allows two typos", () => {
    expect(artistsMatch(me, { artistA: "Groundaton", artistB: "oskar mde k" })).toBe(false);
  });
  it("is strict on very short names", () => {
    const a = { artistA: "Sia", artistB: "Groundation" };
    expect(artistsMatch(a, { artistA: "Sza", artistB: "Groundation" })).toBe(false);
  });
  it("needs both artists", () => {
    expect(artistsMatch(me, { artistA: "Groundation", artistB: "Bob Marley" })).toBe(false);
  });
});

describe("twinCompatible", () => {
  it("matches mirrored slides", () => {
    expect(twinCompatible(me, twin)).toBe(true);
    expect(twinCompatible(twin, me)).toBe(true);
  });
  it("allows ages within one year both ways", () => {
    expect(twinCompatible(me, { ...twin, selfAge: 30, twinAge: 30 })).toBe(true);
    expect(twinCompatible(me, { ...twin, selfAge: 33 })).toBe(false);
    expect(twinCompatible(me, { ...twin, twinAge: 27 })).toBe(false);
  });
  it("needs star signs mirrored exactly", () => {
    expect(twinCompatible(me, { ...twin, selfStarSign: "aries" })).toBe(false);
    expect(twinCompatible(me, { ...twin, twinStarSign: "pisces", selfStarSign: "leo" })).toBe(
      false,
    );
  });
  it("matches nearby cities across borders, not far ones", () => {
    expect(twinCompatible(me, { ...twin, selfCity: lille })).toBe(true);
    expect(twinCompatible(me, { ...twin, twinCity: seattle })).toBe(false);
  });
  it("tolerates one artist typo", () => {
    expect(twinCompatible(me, { ...twin, artistA: "Grondation" })).toBe(true);
  });
  it("needs the same listening decade", () => {
    expect(twinCompatible(me, { ...twin, listeningDecade: 30 })).toBe(false);
  });
});
