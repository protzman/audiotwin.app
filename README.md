# AudioTwin — audiotwin.app

Find the stranger Spotify Wrapped 2026 called your "Audio Twin", then chat with them.
Vite+ · React · TypeScript · Zod · shadcn/ui · Firebase (Auth, Firestore, Hosting, Analytics) · AdSense.

## How matching works (no backend)

Both twins compute the same `pairKey = sha256(shared slide fields + sorted country pair)` on their phones
(`src/lib/match/`). Pairs live in numbered slots `pairs/{key}-0..4`. `firestore.rules` lets at most two
people claim a pair, requires mirrored cities within ~100 km (Spotify may label you by a nearby big city),
locks each account to one card forever, and limits reads of the pair/chat to its two members.
Field roles live in `src/lib/match/fields.ts`. Adjust them once real screenshots are in.

## Develop

```
cp .env.example .env.local   # fill in Firebase web config
vp install
vp dev                        # http://localhost:5173  (/map-demo in dev)
vp test                       # unit tests
vp check                      # format + lint + types
```

City data: put GeoNames `cities1000.txt` + `admin1CodesASCII.txt` in `scripts/data/` and run `vpr cities` (already generated into `public/cities/`).

## Launch checklist

1. Create a Firebase project. Enable Auth providers **Google** and **Apple**, **Firestore**, **Analytics**, and **App Check** (reCAPTCHA v3).
2. Add the web app config to `.env.local`. Set `VITE_FIREBASE_AUTH_DOMAIN=audiotwin.app`.
3. `npx firebase login && npx firebase use --add <project-id>`
4. Hosting: connect the custom domain `audiotwin.app`. Add it to Auth → Authorized domains.
5. Apple: Services ID + key in the Apple Developer account, with redirect `https://audiotwin.app/__/auth/handler`.
6. AdSense: apply with audiotwin.app, set `VITE_ADSENSE_CLIENT` + `VITE_AD_SLOT_*`, put the real line in `public/ads.txt`,
   and enable the Privacy & Messaging consent message for EEA/UK.
7. Tips: create a Buy Me a Coffee page and set `VITE_TIP_URL=https://buymeacoffee.com/<you>` (hidden in production when unset).
8. `vpr deploy` (build + hosting + firestore rules).
9. Before it goes viral: upgrade to Blaze with a budget alert.
