# Més que un portfolio

Personal site of Ramiz Raja, software engineer. Next.js (static export), React, TypeScript, Three.js through React Three Fiber, and GSAP ScrollTrigger.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # writes the static site to out/
npm start        # serves out/ on http://127.0.0.1:4173
npm test         # end-to-end checks, needs `npm start` running and Microsoft Edge
npm run perf     # frame rate, layout shift and transfer size
```

## Change the content

Everything factual is in `src/data/profile.ts` and comes from the CV. To update the CV, replace `public/cv/Ramiz-Raja-Raees-CV.pdf` and edit that file to match.

- **GitHub:** set `github` in `profile.ts` and the link appears in the contact section.
- **Line-up:** `players` in `profile.ts` is ranked strongest first. That order drives the team sheet, the pitch and the order players run on.
- **Shirt number:** `NUMBER` in `src/scene/Jersey.tsx`, and the sentence explaining it in `src/components/Football.tsx`.

## Deploy

`out/` is plain static files, so any host works (Vercel, Netlify, Cloudflare Pages, GitHub Pages at a root domain). Set these at build time; see `.env.example`:

- `NEXT_PUBLIC_SITE_URL`: the live address, so link previews show the share image.
- `NEXT_PUBLIC_FORM_ENDPOINT`: a form service URL. Without it the contact form opens the visitor's email app with the message filled in.

## How it is put together

- `src/scene/` is the stadium. There are no model files: the bowl is swept from a profile, the pitch markings are drawn in a shader, and each seat is one instanced card. `mosaics.ts` turns text and the portrait into card colours.
- One fixed canvas sits behind the page and shows through the hero, football and contact sections. It stops rendering whenever none of them is on screen.
- Page order is set in `src/app/page.tsx` and the menu in `nav` in `profile.ts`; keep them the same. Contact must sit directly before Football, because the camera flies from one into the other.
- `Headline`, `Stripes` and `Card3D` are the shared pieces: turning letters, jersey-stripe section joins, and the gold-edged 3D card.
- `src/components/ScrollStage.tsx` maps scroll position to `stage`, which the camera reads each frame, so scrolling never re-renders React.
- Visitors without WebGL, or with data saver on, get `public/img/stadium.webp`. Reduced-motion visitors get fixed camera positions and shorter sections.

## Opening

You start in the tunnel, walk out (`stage.intro`, timed in `Backdrop.tsx`), and the floodlights strike. Scrolling lifts the camera while the crowd turns its cards to "MÉS QUE UN PORTFOLIO" (`wordMosaic`) and "MORE THAN A PORTFOLIO" is painted on the grass (`GroundWords` in `Stadium.tsx`). The club's motto is Catalan, so that line is too. Without WebGL both lines appear as plain text.

## The shirt

The club's 2026/27 home shirt floats at the end of the tunnel, in the space beside the name. `[data-shirt]` in `Hero.tsx` reserves the space on the page, and the stadium hangs the shirt exactly there on every screen size (`src/scene/HomeShirt.tsx`). It is the same light cloth as the number 10 shirt in the football section (`src/scene/clothShader.ts`); stripes, collar and crest are drawn in `shirtTexture()`. Without WebGL, `public/img/home-shirt.webp` takes its place; `scripts/stills.mjs` renders it.

The line above the name reads "From Chitral", then the Hindu Kush mountains, then "I have dreams to achieve".

## Portrait and crest

The photo appears once, in About. `PhotoCrest.tsx` shows it half blue and half garnet; as you scroll, `src/scene/CrestCards.ts` cuts it into cards that turn over and rebuild as the club crest. Cards near the pointer lift out of the picture. Without WebGL the two pictures fade into each other, and with reduced motion the photo stays.

`scripts/prepare-photo.py` cuts the person out with two background mattes and never reshapes, smooths or retouches a feature. It prints the photo twice, like dye on cloth: `photo-garnet.webp` and `photo-blue.webp`. To tune it, change the call to `dye()`: `natural` is how much real skin colour the face keeps, `fade` is where the shirt dissolves, and `GARNET` and `BLUE` are the colour ranges. The same script makes `portrait-mosaic.png` for the crowd in the football section.

## CareCloud: two scenes

- **Signing, 2025** (`Contract.tsx`): the job staged as a football contract. Scrolling lifts it off the desk, fills in the terms, signs it and seals it. The terms come from `experience` in `profile.ts`, except the start month and the clause, which are written there. The signature is a drawing in an open-licence font, not a real one: replace `path` in `signature.ts` to use your own.
- **Promotion, 2026** (`SubstitutionBoard.tsx`): the fourth official's board takes the junior role off and brings Software Engineer on. It plays once, when the board is in view.

## Type

Headings use Saira at its narrowest width and heaviest weight; reading text is Schibsted Grotesk.

## Trophy cabinet

Each entry in `certifications` (`src/data/profile.ts`) gets a niche in `TrophyCabinet.tsx` and one trophy from `src/scene/Trophies.tsx`, in the same order. To add a certificate, add a seventh model to `build()` there.

## Colour

All text is gold: `--gold` for headings and controls, `--gold-soft` for reading text. Selected states use a navy or garnet fill with a gold outline.

This is a fan-made personal site and is not affiliated with FC Barcelona.

## Club crest

`public/img/crest.svg` is the FC Barcelona crest, a registered trademark of the club. It appears on the shirts in `Skills.tsx` (the `<image>` in `ShirtArt`) and as the picture the portrait turns into in `PhotoCrest.tsx`. To remove it, delete that `<image>` line and point `PhotoCrest.tsx` and `CrestCards.ts` at another picture.
