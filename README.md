# Bloom — a flower made of stars

Pick a name and a flower, and send someone you love a small interactive moment: a glowing envelope,
their name written in stars, and a flower that blooms just for them. Drag to rotate the flower,
pinch or scroll to zoom.

There is no account, no database and no backend. Everything about a bloom (the flower and the
name) is packed into the link you share.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build locally
```

## Deploy

It is a static site, so any static host works.

**Vercel:** import the repository. `vercel.json` already sets the Vite build. Nothing else is required.

**Netlify / Cloudflare Pages / GitHub Pages:** build command `npm run build`, output directory `dist`.

### Link previews

When a link is pasted into a chat, apps read `og:image` to show a card. That needs an absolute URL,
so set `SITE_URL` (for example `https://bloom.example.com`) as a build environment variable.
On Vercel the production domain is picked up automatically.

Share links look like `https://your-site/#for-rose-48616d6964`. Everything after the `#` stays in
the browser and is never sent to the server, so every shared link shows the same generic preview
card; the recipient's name appears only once the page is opened.

## Languages

English, Russian and Uzbek. The language is picked from the browser on first visit, can be changed
with the EN / RU / UZ switch (top right), and is remembered. Share links carry the language
(`#for-rose-48616d-ru`), so the recipient opens it in the language it was sent in.

All text lives in `src/i18n/index.tsx`. To add a language, add its code to `Lang` and `LANGS`, and
a full set of strings (TypeScript will flag anything missing). Names are drawn in Cormorant Garamond,
which covers Latin and Cyrillic.

## Flowers

Rose, peony, tulip, lily, sunflower, chamomile, cherry blossom, lotus, poppy and lavender.
Each is a particle generator in `src/utils/flowers.ts`; the picker thumbnails are drawn from the
same data.

To add one:

1. Add its id to `FlowerType` and an entry to `FLOWER_OPTIONS`.
2. Write a `sampleYourFlower(width, height, count)` function. Copy the closest existing flower
   (`sampleSakura` for radial petals, `sampleLavender` for spikes) and adjust. It must return
   exactly `count` points; `finalize()` guarantees that.
3. Add a `case` to `sampleFlowerTargets`.

## The animation

Everything is drawn on one canvas by `src/components/SpaceParticleCanvas.tsx`, in stages:

1. **Envelope:** 4,800 stars gather into a rose-and-gold envelope with a ruby wax seal. It floats, a glint of light sweeps across it, embers rise, and a ring breathes out from the seal.
2. **Opening:** the seal breaks in a flash and a burst of sparks, the flap swings back, a beam of light pours out and the letter rises.
3. **Galaxy:** the particles flow into a three-armed spiral galaxy with a glowing core.
4. **Name:** the galaxy collapses into the name, with a band of light gliding across it.
5. **Flower:** the flower grows and blooms. Drag to rotate it.

With "reduce motion" turned on in the system settings, the extras (embers, sparks, sweeps, shooting stars) are switched off.

## Cursor

The pointer is a custom star, turns into a flower over buttons and cards, and a ring while rotating the bloom. The SVGs are in the `--cursor-*` variables at the bottom of `src/index.css`; delete that block to go back to the normal cursor.

## Music

The soundtrack is `public/audio/bloom.mp3`. Browsers block sound until the visitor interacts with
the page, so it starts when they press **Create bloom** (or the first tap, or when the envelope is
opened). Replace the file with your own track; **only use music you have the rights to publish.**

## Project layout

```
src/App.tsx                       flow: setup → envelope → name → flower
src/components/SetupScreen.tsx    name + flower picker
src/components/SpaceParticleCanvas.tsx   the particle scene
src/components/ShareDialog.tsx    copy link / WhatsApp / Telegram / email
src/utils/flowers.ts              flower generators
src/utils/shareLink.ts            encodes and decodes the share link
```
