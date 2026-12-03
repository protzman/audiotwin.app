# AudioTwin — audiotwin.app

Find the stranger Spotify Wrapped 2026 called your "Audio Twin", then chat with them.
Vite+ · React · TypeScript · Zod · shadcn/ui · Firebase (Auth, Firestore, Hosting, Analytics) · AdSense.

## How matching works

No backend: both twins hash the same key on their phones (the two artists, spaces ignored, the listening decade and the
pair of star signs), and pairs live in private slots `pairs/{key}-0..4`. `firestore.rules` is the matching
engine: it checks ages within ±1 (both stored only as hashes) and cities within ~100 km both ways, lets
at most two people claim a pair, locks each account to one card, and limits reads to the two members.
The full contract (v6) is in [docs/matching-v6.md](docs/matching-v6.md).

### Matching versions / v5 sunset

v5 cards are still matched through a legacy exact-key join for backwards compatibility. Later, we may
force v5 card holders to re-enter by moving `ONE_ROW_LIVE_MS`, dropping the legacy join, and removing
the v5 rules. Ideally, we will send a re-entry email first, once match emails exist.

## Develop

```
cp .env.example .env.local   # fill in Firebase web config
vp install
vp dev                        # http://localhost:5173  (/map-demo in dev)
vp test                       # unit tests
vp check                      # format + lint + types
```

Artist suggestions ("Did you mean …?"): refresh `src/lib/match/topArtists.json` now and then with
`TOKEN=$(gcloud auth print-access-token) node scripts/top-artists.mjs` (reads only artist names).

City data: put GeoNames `cities1000.txt` + `admin1CodesASCII.txt` in `scripts/data/` and run `vpr cities` (already generated into `public/cities/`).

## Launch checklist

1. Create a Firebase project. Enable the **Google** Auth provider, **Firestore**, **Analytics**, and **App Check** (reCAPTCHA v3).
2. Add the web app config to `.env.local`. Set `VITE_FIREBASE_AUTH_DOMAIN=audiotwin.app`.
3. `npx firebase login && npx firebase use --add <project-id>`
4. Hosting: connect the custom domain `audiotwin.app`. Add it to Auth → Authorized domains.
5. AdSense: apply with audiotwin.app, set `VITE_ADSENSE_CLIENT` + `VITE_AD_SLOT_*`, put the real line in `public/ads.txt`,
   and enable the Privacy & Messaging consent message for EEA/UK.
6. Tips: create a Buy Me a Coffee page and set `VITE_TIP_URL=https://buymeacoffee.com/<you>` (hidden in production when unset).
7. `vpr deploy` (build + hosting + firestore rules).
8. Before it goes viral: upgrade to Blaze with a budget alert.
