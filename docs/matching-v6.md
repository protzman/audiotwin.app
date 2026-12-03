# Matching v6 — contract

v5 hashed every field into one exact key, including both ages and both countries. An age off by one
(birthdays) or a twin just across a border (Spotify says "close to Ghent, Belgium", you live in Lille)
meant two real twins never met. v6 is the same design with two fields made forgiving:

| Field                           | v5                                         | v6                                                    |
| ------------------------------- | ------------------------------------------ | ----------------------------------------------------- |
| Two artists + listening decade  | exact, in the key                          | exact, in the key                                     |
| Star signs (mine and my twin's) | exact, in the key                          | exact, in the key                                     |
| Ages (mine and my twin's)       | exact, in the key                          | **±1 both ways**, checked by the rules                |
| Location                        | country in the key + cities within ~100 km | **cities within ~100 km both ways**, no country check |

All of it is still required: there is no partial or "possible" match. Nothing is readable by anyone
except a pair's two members, exactly like v5. No server code: only writes and `firestore.rules`.

Speed target: lock-in in under a second. All writes go through `restBatch` (REST). The SDK's write
stream reconnects after every rule rejection, which was the old ~9 s.

## Backwards compatibility with v5 (and its sunset)

The ~2,000 v5 cards stay live: every v6 lock-in also tries a blind **join** on the exact v5 pair id
(`computePairKey` + `pairDocId`, unchanged). New v5 pairs can no longer be **created**.
`ONE_ROW_LIVE_MS` in `src/pages/Me.tsx` stays put: v5 card holders are not forced to re-enter.

**Later (v5 sunset):** once most v5 holders have re-entered or Wrapped season is over, move
`ONE_ROW_LIVE_MS` to the v6 launch time (this forces everyone else to re-enter), remove the legacy join
from `submit.ts`, and remove the v5 branches from `firestore.rules`. Ideally send a "re-enter your card"
email first, once match emails exist.

## v6.1: artist spelling (Dec 3, 2026, live 2026-12-03T05:09:00Z)

v6.1 is v6 with spaces removed from artist names in the key ("Tate Mc Rae" = "Tate McRae"), under a
new prefix `audiotwin-v6.1`. Pairs and cards look exactly like v6 (`v: 6`), so the rules are unchanged.
Cards created before v6.1 are still found: lock-in also tries a join on the pre-6.1 key, slot 0,
with age hashes salted by that key. Typos still don't match (the key stays exact), so the form
suggests popular spellings ("Did you mean Chappell Roan?") from `src/lib/match/topArtists.json`,
which `scripts/top-artists.mjs` regenerates from the artist names on pair docs. The lock-in dialog
and a dismissible card on older waiting cards explain that matching depends on spelling.

## Key and hashes (`sha256` lowercase hex via `crypto.subtle`)

```
V6 = "audiotwin-v6.1"          // pre-6.1 cards: "audiotwin-v6" with normalizeText (spaces kept)
artists = sort([artistKey(artistA), artistKey(artistB)])   // artistKey = normalizeText without spaces
signs   = sort([selfStarSign, twinStarSign])          // lowercase canonical; mirrored, so sorting makes both twins equal
key k   = sha256(`${V6}|${artists[0]}|${artists[1]}|${listeningDecade}|${signs[0]}|${signs[1]}`)
ageH(n) = sha256(`${k}|age|${n}`)
selfAgeH  = ageH(selfAge)
twinAgeHs = [ageH(twinAge-1), ageH(twinAge), ageH(twinAge+1)]     // skip ages < 1 or > 120
```

Ages are never stored as numbers, only as these hashes, which keeps the privacy page's promise.

**Which way round the signs go:** my key has my sign and my twin's sign. Their key has the same two
signs, swapped, so it's equal after sorting. Each person's own sign is also checked by the key itself:
if I typed the wrong sign for myself, the sorted pair differs and there's no match, as intended (signs
are exact).

## Documents

**v6 pair id** `${k}-${slot}`, slot 0–4: the same format and regex as v5 (`^[0-9a-f]{64}-[0-4]$`).
v6 keys use a different prefix, so they never collide with v5 keys.

**`pairs/{id}` (v6)** = the v5 fields plus `v: 6, aSelfAgeH, aTwinAgeHs`.
**`users/{uid}` (v6)** = the v5 fields plus `v: 6, selfAgeH, twinAgeHs`.
A user doc written by a legacy v5 join has **no** v6 fields (the same shape as today).

`nearDist(a, b)` = `isNear` without the `cc` check (the same `NEAR` numbers, and the same `a.lat`
choice of longitude tolerance). It must stay identical to `nearDist()` in `firestore.rules`.

## Lock-in (`submitCard`, `src/lib/match/submit.ts`)

1. Compute `k`, the age hashes, and the legacy v5 pair id. This happens locally and is free.
2. **Round trip 1, all in parallel:** one legacy v5 join batch on the v5 id (exactly today's `join`),
   one join on the pre-6.1 v6 id (slot 0), plus one v6.1 join batch per slot `k-0 … k-4`:
   set `users/{uid}` (role B, `pairKey` = that slot, v6 fields), and update the pair (`memberB`,
   `status: "active"`, `joinedAt`). The rules let at most one through, because each needs
   `users/{uid}` not to exist. If one commits, return role B.
3. **Round trip 2:** create in slot 0: set `pairs/k-0` (v6, waiting) and `users/{uid}` (role A, v6).
   If it commits, return role A.
4. If slot 0 was rejected (it's taken), first retry the v6 joins (my twin may have created it a moment
   ago), then try creating slot 1, and so on through slot 4. If every slot is taken, write a `conflict`
   card on slot 0, the same as v5 does today.

Typically that's 2 round trips. A shared artist pair, decade and sign pair is extremely rare, so slot 0
is almost always free.

## Rules (`firestore.rules`)

- `nearDist(a, b)`: `near()` without `a.cc == b.cc`.
- **users create**: allow the optional keys `v`, `selfAgeH`, `twinAgeHs`. Either all present
  (`v == 6`, `selfAgeH` is 64 hex, `twinAgeHs` is a list of size 1–3) or none. Everything else is
  unchanged.
- **pairs create**: v6 only (`d.v == 6`). The keys are today's plus `v, aSelfAgeH, aTwinAgeHs`. The `a*`
  hashes must equal the creator's user doc after the batch, `u.v == 6`. Everything else as today's
  `validCreate`.
- **pairs update (join)**:
  - if `resource.data.v == 6`: the same shape checks as `isJoin`, plus `u.v == 6`,
    `u.selfAgeH in r.aTwinAgeHs && r.aSelfAgeH in u.twinAgeHs`, and
    `nearDist(u.selfGeo, r.aTwinGeo) && nearDist(u.twinGeo, r.aSelfGeo)`
  - if the pair has no `v`: today's `isJoin`, unchanged (the legacy join)
  - `isBlock` unchanged
- Everything else (delete, messages, reports, user updates) is unchanged.
