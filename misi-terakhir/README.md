# Misi Terakhir 2026

One last mission before the year becomes a memory. A phone-first adventure from Ananda for Zahra.

## Deploy to Vercel

1. In Vercel choose **Add New > Project** and import this GitHub repository.
2. Set **Root Directory** to `misi-terakhir`. The repository root is a Flutter app and won't build.
3. Deploy. No environment variables, database or API keys are needed.

Vercel publishes production from the default branch. Merge this work there first, or choose its branch under Settings > Environments > Production. Preview addresses may ask visitors to log in to Vercel, so send Zahra the production address.

From a terminal: `cd misi-terakhir && npx vercel --prod`.

## Prepare the mission (Ananda)

1. On your phone, open `/ruang-sutradara` on the deployed site.
2. Fill in the WhatsApp, Spotify, Maps and email missions. Incomplete missions are left out.
3. Tap **This is Ananda's phone**.
4. Tap **Make Zahra's invite link** and send it to her.
5. Keep the page nearby. When she calls, read out the live code. It also opens any file she's stuck on.

Always use the same address and browser: your draft is stored there.

**Never commit personal content.** This repository is public.

## How it works

| Area | Where |
|---|---|
| Chapter order and unlocking | `src/lib/store.ts` |
| Invite link, mission content | `src/lib/content.ts` |
| Answer checks, live code | `src/lib/answers.ts` |
| Photos and voice notes | `src/lib/photos.ts` |
| Awards | `src/data/awards.ts`, `src/lib/certificate.ts` |
| Swapping contributions | `src/lib/envelope.ts` |
| Maps, route order | `src/lib/maps.ts` |
| Final letter | `src/lib/letter.ts` |
| Countdown, calendar | `src/lib/time.ts` |

There is no database. Text is kept in localStorage; photos and recordings in IndexedDB. The two of you exchange files ("envelopes") through WhatsApp.

## What leaves the phone

- Photos and recordings: only inside an envelope the person sends.
- A place name: to OpenStreetMap's search, when someone taps Search.
- A short Google Maps link: through `/api/resolve-map`, to find its coordinates. Not stored by the app.
- Map tiles: loaded from OpenStreetMap.

## Limits

- The site can't see what happens in WhatsApp, Spotify, Maps or email. Codes prove she was there.
- The invite link is packed, not encrypted. Anyone holding it could decode the text. Answers are hashed, but short ones can be guessed.
- `/ruang-sutradara` has no password. It shows nothing private on anyone else's phone.
- Browsers can erase site data. Safari may do so after about a week without a visit. A sealed envelope is the backup.
- Route distances are straight lines; the directions button hands over to Google Maps.

## Develop

```
npm install
npm run dev
npm run lint && npm test && npm run build
npm start -- -p 3100   # then, in another terminal, with Playwright installed:
npm run test:e2e
```
