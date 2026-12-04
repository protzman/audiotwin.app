# Taste matching — plan

**Status:** approved, building (Dec 4, 2026). Collection ships first; matching after a dry run.

AudioTwin today matches you with exactly one person: your Spotify Audio Twin, by exact hash.
Taste matching is a **second, separate feature**: upload your _Top artists_ and _Top songs_
Wrapped slides, and get matched with someone who has your exact top 5 artists, and with small
groups whose taste is genuinely close — not just "also likes Taylor Swift."

Each person can have **up to 5 chats**:

| Chat             | How you get it                                                            | Max |
| ---------------- | ------------------------------------------------------------------------- | --- |
| Twin             | As today (exact hash of the Audio Twin slides)                            | 1   |
| Top-5 twin (1:1) | Someone with the **same 5 top artists**, any order (keys via `artistKey`) | 1   |
| Taste groups     | 3–5 people where **every pair** qualifies under the scoring below         | 3   |

Twin matching does not change. Taste matching sits next to it.

## Why — the poll

Waiting-page poll (`matchPoll/{uid}`, tally with `node scripts/poll-results.mjs`). Snapshot at 473
votes (Dec 4; it was 37 on Dec 3):

| How to match                     | Votes |     | Group size     | Votes |
| -------------------------------- | ----- | --- | -------------- | ----- |
| 3 of top 5 artists + songs (mix) | 54%   |     | 3–5            | 49%   |
| Exact top 5 artists (100%)       | 39%   |     | 1 (one-on-one) | 34%   |
| 3 of top 5 songs                 | 8%    |     | 6–10           | 10%   |
|                                  |       |     | 10+            | 8%    |

Recurring ideas: join one-on-one _and_ several groups, stay anonymous until both are comfortable,
Discord / Instagram / WhatsApp, genre matching, a shared playlist, advertise internationally.

**Reading:** songs-only is out. Both leading answers say _a close match, not a generic one_. So:
the one-on-one is the literal **exact top 5** (rare, special — like the twin match), and the
scored "mix" rule drives **groups of 3–5**, which now lead the group-size question. Big groups
don't have support. People can be in up to 3 groups.

## Principles

1. **A match must rest on something distinctive.** Sharing only mega-popular artists never
   qualifies. Someone with 3 niche artists + Bad Bunny + Taylor Swift must not be put with
   generic Bad Bunny / Taylor Swift fans.
2. **"Still looking" beats a bad match.** Rare taste waits; the bar never drops to mainstream-only.
3. **Privacy stays tight.** Nobody can browse who listens to what. Users only ever see the people
   they're matched with. Profiles are readable only by the matching function.
4. **Opt-in and deletable.** Clear consent at submit; "Delete my data" removes the profile.

## User flow

1. **Entry point** on the home/waiting page (and after a twin match): "Find people with your taste."
2. **Upload** both screenshots in one drop zone, any order. The app detects which is which.
3. **Review form**, pre-filled by OCR:

   ```
   Your top artists                 Your top songs
   1 [Sarah Klang    ]              1 [Forever Is Not That Long] by [Jelly Crystal, Nicole Sabouné]
   2 [Ares           ]              2 [Chemistry               ] by [ ⚠ fill in              ]
   3 [Siamese        ]              3 [Cherry Blossom          ] by [Empire Of The Sun       ]
   4 [Maja Francis   ]              4 [Happy Ending            ] by [Jelly Crystal, Alice Boman]
   5 [Spacey Jane    ]              5 [Predator                ] by [ ⚠ fill in              ]

                        Does this look right?   [Submit]
   ```

   - Missed fields are left **empty and highlighted**; everything stays editable.
   - Artist inputs reuse the "Did you mean…?" suggestions (`topArtists.json`).
   - Preference: exact top-5 one-on-one, groups, or both (from the poll idea).
   - Consent line on the submit button (profile stored for matching, deletable).

4. **Waiting state:** "Looking for your people…" Rare taste gets an honest, positive message:
   "Your taste is rare — we're still looking for someone who shares it."
5. **Matched:** a new chat appears next to the twin chat (see _UI_ below).

## Screenshot reading (OCR)

Tested Dec 3 with raw Tesseract (`eng`, no preprocessing) on one real pair of slides:

- **Top artists** (exported story image): the numbered list at the bottom read perfectly, except
  `SpaceyJane` lost its space — harmless, since artist keys already ignore spaces (`artistKey`).
  The artist cards above the list are noise; parse only the numbered list.
- **Top songs** (raw phone screenshot): all 5 titles read (`ForeverisNotThatLong` lost spaces);
  3 of 5 artist lines read, including comma-separated features. Both `Siamese` lines were missed
  (thin text next to white album art). The app's `preprocessImage` should help; the review form
  covers the rest.

Parser requirements (`src/lib/ocr/`, next to `parseWrapped.ts`):

- Detect slide type by structure (numbered rows of one line vs. title + artist line pairs), not by
  heading text, so Spanish/German slides work.
- Songs: pair each title with the following artist line; split artists on commas / "feat." / "&".
- Ignore phone chrome: status bar, the "now playing" pill at the top (repeats song #1), "Share this
  story", "Next", "Top 20".
- Handle both the exported story image and raw screenshots.
- Normalize like `normalizeText`; compare titles and artists with spaces removed.
- **Bonus, optional:** artist cards show "Top fan %" and "Global fan #". `rank ÷ pct` estimates
  an artist's total listeners (e.g. 419 ÷ 0.05% ≈ 840k) — an outside popularity signal for cold
  start. The raw OCR didn't read these small numbers; nice-to-have only.

**First step before building anything else:** collect ~10 real slide pairs (EN/ES/DE, story
exports and raw screenshots) and measure how many fields the parser fills correctly.

## Data per profile

- Up to **5 top artists** (ranked).
- **5 songs**, each with title and its artist(s).
- **Artist set** = top artists ∪ song artists, deduplicated: usually 5–10 artists. An artist in
  both lists (e.g. Siamese above) is a strong signal and gets extra weight.
- Preference: `one` | `group` | `both`.

## Rarity: what counts as mainstream

Rarity is measured **inside AudioTwin**, not against all of Spotify — what matters is what's common
among the people you could be matched with.

- Each profile increments a counter per artist and per song (server-only docs).
- `weight(item) = log(N / count(item))` (IDF-style): mega-popular ≈ 0.1, mid-size ≈ 1, niche ≈ 3–5.
- **Mainstream tier = a share of profiles, not a fixed list:** an artist on more than ~2% of
  profiles is mainstream. It adjusts automatically as the app grows. (Tune the cutoff on real data.)
- **Cold start:** seed counts from the twin pairs' `artistA`/`artistB` (thousands of data points;
  `scripts/top-artists.mjs` already counts them), then blend into profile counts as uploads arrive.
- **Songs:** a shared song only adds weight beyond its artist if it's rare _among that artist's
  fans_ — a shared _Fate of Ophelia_ adds ~nothing on top of a shared Taylor Swift; a shared deep
  cut counts. Generic titles ("Home", "Stay") are keyed with their artist, so they don't collide.
- Quirk (a feature): if the audience skews toward a scene, its big artists count as mainstream here
  even if they aren't globally.
- Optional later: Spotify artist popularity as an outside prior (API access for new apps is
  restricted — verify first).

## Scoring and qualifying

For two profiles A and B:

- `score = Σ weight(shared artist) + Σ extra weight(shared song) + small rank bonus`
  (both having an artist at #1 counts a little more than #1 vs. #5).
- **Gate:** they qualify only if they share **at least one item outside the mainstream tier**.
  Mainstream overlap is a tiebreaker only.
- **Threshold:** score ≥ T (tune on real data with the dry run).

Example — profile with 3 niche artists + Bad Bunny + Taylor Swift:

| Candidate shares               | Result                    |
| ------------------------------ | ------------------------- |
| Bad Bunny, Taylor Swift        | ❌ no distinctive overlap |
| 1 niche artist                 | ✅ weak                   |
| 2 niche artists + Taylor Swift | ✅ strongest              |
| 2 niche artists                | ✅ strong                 |

## One-on-one vs. groups

- **One-on-one = exact top 5:** the same 5 top artists, any order, compared by `artistKey` (spaces,
  case, accents ignored). `exactKey` = the 5 sorted keys joined. It still needs **at least one
  non-mainstream artist** among the 5 — five chart-toppers in common is not a match. No fallback:
  it is rare, and "still looking" is the honest state. At most one at a time.
- **Groups of 3–5 (scored):** form only when every pair in the group qualifies on its own — in
  practice a cluster around the same niche artists. Four people who each share something
  different with you is not a group. You join an open group (under 5) where you qualify with
  every member; otherwise a new group of 3 forms from you + 2 people who qualify with you and
  with each other. Hard cap 5; closed when full.
- **Up to 3 groups per person.** Two of your groups may not share 2+ of the same other people, so
  each group is genuinely different.
- People choose one-on-one, groups, or both.
- Contact is **in-app chat only**, anonymous, with the twin chat's report and block.

## Waiting and fallback

- Matching is on arrival, like twins: your profile waits until someone close shows up.
- Groups: after N days (start with 3) the distinctive bar loosens from niche to mid-size. It
  **never** loosens to mainstream-only. The exact top-5 one-on-one never loosens.
- Later: co-occurrence ("people with X often have Y") as a weaker similarity signal for niche taste.

### Leaving the pool once matched

Matched people stop being candidates. This is mainly for correctness (no second one-on-one, no
6th group member); it also keeps each upload's scoring work proportional to the people _still
waiting_, not everyone who ever uploaded.

- Each profile has server-set `oneMatchId` (null while seeking) and `groupIds[]`. The function only
  queries profiles that want one and have `oneMatchId == null`, or want groups and have fewer than
  3 groups (keep a `groupCount` field for the index).
- "Both" users leave only the pool they were matched in; they stay searchable for the other.
- A group with open seats stays findable until it has 5 members, then closes.
- **Back into the pool** when a match ends: block, leaving a group, or the other person deleting
  their data. Re-set the flag; their profile is scored again like a new arrival.
- **Rarity counts (`tasteCounts`) still include everyone**, matched or not. Rarity describes the
  whole audience; dropping matched people would make popular artists look rarer over time.

## Architecture

This is the app's **first server code** — twin matching has none (the rules are the engine).
Comparing people needs a server because no client may read other people's profiles.

- **Cloud Functions** (Node 22, `firebase-functions` v2, Blaze plan is already on) in `functions/`,
  bundled with tsdown so they share the pure scorer in `src/lib/taste/score.ts`. Add `functions`
  to `firebase.json` and the deploy script's `--only`.
  - `onTasteProfileCreated`: update counters, find the exact top-5 match, fill up to 3 groups.
  - `onTasteProfileDeleted`: leave groups, end the one-on-one (the other person re-enters the
    pool), delete the person's messages — server-side, so cleanup can't stop halfway.
- **Collections** (names provisional):
  - `tasteProfiles/{uid}` — the profile. Rules: owner can create/delete their own; **no client
    reads of others**; owner may read their own.
  - `tasteCounts/{itemKey}` — counters. Server-only.
  - `tasteMatches/{id}` — `members: [uid…]`, `kind: one|group`, `status`. Members can read;
    created only by the function.
  - `tasteMatches/{id}/messages` — reuse the twin message rules (members only, 1 msg/s via
    `users/{uid}.lastMsgAt` or a per-match tick).
- Report/block reused per match. Block in a group = leave the group.
- `deleteMyData`: delete profile, leave/close matches, delete own messages.
- `firestore.rules` keeps the "nobody can list" stance everywhere.

## UI

Mobile-first throughout; the chat inbox works like Instagram DMs.

- **Chats list = all 5 slots, always shown:** Twin, Top-5 twin, Group 1–3. A slot with no match
  yet shows its state ("Waiting for your twin", "Coming soon", "Looking for your people…") and
  is **not clickable**. Matched slots open the conversation.
- **Desktop (`/chat`, `/chat/:id`):** two panes — the chats list on the left, the selected
  conversation highlighted on the right. With nothing selected, the right pane shows a short
  empty state.
- **Mobile:** one pane at a time. `/chat` shows the list; tapping a chat slides to the
  conversation (`/chat/:id`) with a back arrow; back slides to the list. URLs drive it, so the
  browser/OS back gesture works.
- **`/me`** keeps the globe on desktop and links to the chats. The auto-redirect into the twin
  chat goes away; `/twin/:pairKey` redirects to the twin chat inside the new inbox.
- The team-message popup (`Notices`) stays separate from chats.

## Privacy and cost

- New stored data: top artists and songs, per opted-in user. Update the privacy page (what, why,
  retention, deletion) before launch. Not readable by other users.
- Cost: one function run per profile; scoring against the waiting pool is cheap at this scale.
  The bigger cost is live chat listeners — cap group size, keep listeners per open chat only.
  Firestore reads were already ~40k/day of the 50k free tier on Dec 3.

## Rollout

1. **OCR** — a new parser (`src/lib/ocr/parseTopLists.ts`; today's OCR only reads the Audio Twin
   slides). Needs ~10 real slide pairs (EN/ES/DE, story exports and raw screenshots); commit only
   the OCR text as fixtures. (2–3 days)
2. **Upload + review form + profile storage** (`/taste`), with consent and deletion. Ship this
   first while Wrapped is fresh: collect profiles _before_ matching exists ("we'll match you as
   soon as we launch"). (1–2 days)
3. **Dry run** — `scripts/taste-dryrun.mjs` runs the scorer over collected profiles and prints
   totals only (exact 1:1s, groups formed, score distribution); tune the mainstream cutoff and
   T. No one is matched yet. (1 day)
4. **Matching functions** — exact top-5 one-on-one and groups (up to 3), same release; backfill
   everyone already collected. (3–4 days)
5. **Chats** — generalize `ChatRoom` to any chat path, `/chat/:matchId`, and a Chats list on
   `/me` (twin pinned, then 1:1, then groups) with back navigation; drop the auto-redirect into
   the twin chat. (1–2 days)

Total: about 1½–2 weeks.

## Open questions

- Mainstream cutoff (2% of profiles? top 50–100 artists?) and threshold T — decide from the dry run.
- Fallback timing (3 days?) and whether to tell people when the bar loosens.
- Should twins see each other's taste overlap? (Probably a nice touch: "you both have Siamese.")
- Do we use the "Top fan %" / "Global fan #" numbers?
- Discord channel idea from the poll — separate from this, maybe a cheap first step for community.
