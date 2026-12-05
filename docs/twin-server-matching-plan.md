# Server-side twin matching + one 4-slide onboarding

Agreed with the owner on 2026-12-04. Built on 2026-12-04 (not yet deployed).

**Change from the owner while building:** re-uploading moves a person off the hash system. Once
their twinProfile is matched with joins live, the server deletes the age hashes from their users
doc (`v`, `selfAgeH`, `twinAgeHs`) and their waiting pair (`aSelfAgeH`, `aTwinAgeHs`; `v` stays so
no legacy rule path opens). It is skipped in dry run, because new signups still rely on the
client-side hashed joins until server joins are on. The /me nudge is a lime-bordered card: "We
made some changes. If you want a quicker match, re-upload your card one more time." It replaces
the old spelling-check card.

**Live from the start (owner, 2026-12-04):** joins and hash removal are on by default; the
dry-run step below was skipped. Kill switch: set `twinMeta/config.joins = false` (server-only
doc) and the server only logs `twin dry run: would match …`.

## Why

Twin matching today is a hash computed on the phone (see docs/matching-v6.md): artists + listening
decade + star signs → pair key; ages stored only as hashes; cities checked by Firestore rules. It
is rigid: one character off and there is no match, every rule fix needs a new key version, nothing
can be re-matched, and there are no stats. At the time of writing: 5,737 pairs, 0 matched.

Taste matching already runs server-side (Cloud Functions, functions/src/matching.ts) on plain
data. Twin matching moves to the same model.

## Decisions (owner)

- **No hashing for new twin data.** Store plain values, readable only by the server (and each
  person for their own record). Matching rules can then change and be re-run without re-uploads.
- **One onboarding:** 2 Audio Twin slides + Top artists + Top songs in one upload.
  - Taste slides are **skippable** ("Add later").
  - Listening decade stays **required** (server matching requires it too).
- **Twin and taste stay separate collections**, both keyed by uid (linked, not merged). A helper
  can return one "profile" view with a twin part and a taste part.
- **Existing users are never forced to re-upload.** Re-adding slides is an optional upgrade.
- **Privacy copy:** drop the hashing claims and say plainly what is stored for new uploads.

## Constraints

- Existing users docs, pairs and tasteProfiles are untouched; existing rules only widen.
- During this season, new signups **also** create the old hashed card (`submitCard` in
  src/lib/match/submit.ts). That way they can still meet the people waiting on the old system,
  and /me and /chat keep working unchanged. Drop the old card in a later season.
- Old card ↔ old card matching is not attempted. Ages and star signs there exist only as hashes,
  and the privacy page promised those people they aren't stored as values. Never reverse them.

## Data

New collection `twinProfiles/{uid}`.

Client-written (owner only):

| Field                                 | Notes                                                       |
| ------------------------------------- | ----------------------------------------------------------- |
| `artistA`, `artistB`                  |                                                             |
| `listeningDecade`                     | 10–100 (see `LISTENING_DECADES` in src/lib/match/fields.ts) |
| `topGenre`                            |                                                             |
| `selfAge`, `selfStarSign`, `selfCity` |                                                             |
| `twinAge`, `twinStarSign`, `twinCity` |                                                             |
| `createdAt`                           |                                                             |

Server-only fields (the client may not write them):

| Field         | Notes                                                     |
| ------------- | --------------------------------------------------------- |
| `artistKeys`  | `tasteKey` of both artists, sorted (src/lib/taste/key.ts) |
| `processedAt` |                                                           |
| `matchedAt`   |                                                           |

Rules:

- Owner can `get`. Nobody can list.
- Owner can create/update, with shape validation mirroring `cardInputSchema`
  (src/lib/match/schema.ts), plus `exists(users/me)`.
- Owner can delete.

Indexes and backfill:

- Index on twinProfiles: `artistKeys` CONTAINS + `listeningDecade`.
- One-off backfill: add a server field `artistKeys` to waiting `pairs`, computed from their plain
  `artistA`/`artistB`, so old cards can be found.
- Index on pairs: `artistKeys` CONTAINS + `status`.

## Matching

Put it in functions/src/twin.ts and wire it in functions/src/index.ts.

Triggers: `onDocumentWritten("twinProfiles/{uid}", retry: true)`, plus the weekly sweep. Skip if
my users doc is already in an active or blocked pair, or has role "conflict".

1. **New ↔ new.** Query twinProfiles by each of my artistKeys (limit 50). Keep candidates where
   the pure function `twinCompatible(me, them)` holds:
   - **Artists:** the same two keys, or one exact and the other within a small edit distance.
   - **Decade:** equal.
   - **Star signs:** mirrored exactly.
   - **Ages:** mirrored, within ±1.
   - **Cities:** mirrored, using `nearDist` from src/lib/match/pairKey.ts.
   - **Candidate:** not already actively paired.
2. **New ↔ old card.** Query waiting pairs by artistKeys. `matchesOldPair(me, pair)` tests _my_
   claims against the old card, without reversing any hash. All of these must hold:
   - Recomputing the v6.1 key from the pair's own artists and decade, with my mirrored star
     signs, gives the pair id's prefix.
   - My `twinAge` ±1 hashes contain `pair.aSelfAgeH`.
   - My `selfAge` hash is in `pair.aTwinAgeHs`.
   - The cities pass `nearDist`.

   Reuse `computeV6Key` and `ageHashes` from src/lib/match/pairKey.ts.

3. **Join** (in a transaction).
   - Use the waiting pair that exists: the old card's, or the older of the two new people's.
   - Set `memberB`, `status: "active"` and `joinedAt`.
   - Point the other person's users doc at it (`pairKey`, role "B").
   - Delete their now-empty waiting pair.
   - /me and /chat follow `users.pairKey`, so no client change is needed for the chat to open.

The pure logic (`twinCompatible`, `matchesOldPair`, edit distance) lives in
src/lib/match/server.ts with unit tests. It is bundled into functions the same way src/lib/taste
is (`vp pack`; add the file to functions/tsconfig.json).

## Onboarding (client)

**Submit page** (src/pages/Submit.tsx):

- One upload of up to 4 screenshots.
- Each OCR text goes to both `parseWrappedText` and `parseTopListsText` (src/lib/ocr/*). Twin
  fields and top lists are merged separately with `mergeOcr` and `mergeTopLists`.
- Review shows the twin card (as today), plus a taste section (Top-5 twin / groups) with
  "Add later".
- Save in this order:
  1. `submitCard` (the old card)
  2. the `twinProfiles` doc
  3. `saveTasteProfile` (src/lib/taste/profile.ts), if taste was given

**Upgrade for existing users:**

- On /me in the waiting state, show "Improve your chances: re-add your Audio Twin slides". It
  opens the same page in upgrade mode: no `submitCard`, it writes only `twinProfiles`, and taste
  too if they don't have it.
- Taste-only people already have /taste; /me also nudges them to add their twin slides.

**Deletion:** `startOver` and "Delete my data" (src/lib/deleteData.ts, and preview.ts for dev)
also delete `twinProfiles/{uid}`.

## Copy (en/de/es)

Update the Privacy page; the FAQ ("Is my age and star sign stored anywhere?", "What goes into a
match?"); the signup screen; public/llms.txt; and /safety.

- Drop the hashing claims.
- State that the artists, decade, genre, ages, star signs and cities from your slides are stored,
  readable only by the matching server, and deletable at any time.
- Keep: screenshots never leave the device, anonymous chat, no public profiles.

## Rollout

1. Build with unit tests; run `vp check` and `vp test`.
2. Deploy rules, indexes and functions with matching in **dry-run** (log would-be matches only),
   and run the pairs.artistKeys backfill.
3. Read the dry-run logs on production and report the counts to the owner, then enable joins.

Deploy notes:

- Commit and push before deploying (`vp run deploy`).
- Functions with retry policies need `firebase deploy --only functions --force`. Never use
  `--force` for indexes.
- Admin scripts run from `functions/` with `GOOGLE_CLOUD_QUOTA_PROJECT=audiotwin-app`.

## Verification

**Unit tests:**

- `twinCompatible`: mirroring, ±1 age, nearby cities, typo tolerance, decade mismatch.
- `matchesOldPair`: against a card built with the `submitCard` fixtures
  (src/lib/match/submit.test.ts).

**Live test.** Use the test account audiotwinapp@gmail.com as the Gent twin of the owner's main
account (Falls Church ↔ Gent, oskar med k + Groundation, 20s), as before:

- (a) new ↔ new, via two twinProfiles;
- (b) new ↔ old, against the main account's existing waiting card, with an artist typo;
- the chat opens on both accounts.

Then clean up: put the main pair back to waiting and delete the test account's data, after
showing the owner what will be removed.

**Logs:** no function errors.
