# Wake site: final build for publishing

This is the complete, finished source for the Wake marketing site. It replaces
the previous version of the repo. Design has been signed off on desktop and mobile.

## Publish

1. Replace the repo contents with this folder (keep your own `.git`, `.env*`
   files and the `supabase/` folder; they are not included here and nothing in
   them changed).
2. `npm install`
3. `npm run typecheck` (passes clean)
4. `npm run build` (passes; the "chunk larger than 500 kB" notice is only a warning)
5. Deploy as before (Vercel). Environment variables are unchanged:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## One asset to replace on the CDN (recommended)

The H.264 re-encode of the hero video (1920x1080) is in the `for-cdn` folder of the tar package Jackson sent; it is kept out of this repo.
The file currently at
`https://blizticvids.b-cdn.net/wakevideos/wakenofade1.mp4` is HEVC, which
some browsers (Chrome/Firefox on many machines, most Android) will not play.
Upload this one over it at the same path. No code change is needed.

## What changed (summary)

- Header: fixed, logo left + links (Why Wake, Intelligence, Ghost OS, Ask);
  frosted over light sections, dark over the Ghost OS section. On phones:
  centred logo only, which fades out as the hero headline reaches it.
- Hero, story and feature copy updated; purple accent period; pen underline on
  "Intelligence".
- Background: scroll-linked fade of the wave video, then `TideTransition.tsx`
  (canvas wave) into a constant navy `#070710` to the bottom of the page.
- Ghost OS section (`src/components/ghost-os/`): stacked Raw Data → orb →
  Actionable Insights demo with animated wires; 10 scenarios in
  `scenarios.ts` rotate in order. All scenarios are measured on load by hidden
  probes so the demo is sized to the tallest one and nothing moves between
  them. Scenarios can be added/edited in `scenarios.ts` only.
- `BorderTrace.tsx`: soft light that drifts around the demo panels and the Ask box.
- Ask section: typed-then-sent prefilled question; opens the contact form.
- "Try Wake" button opens the same contact form without the question field
  (saved with question "Try Wake request").
- Scroll reveals (`useReveal`), phone-only layout rules (all under
  `max-width: 900px`, desktop unaffected).

## Hero video (updated Dec 2026)

The hero now plays `wake-hero-loop.mp4`: the wave clip re-encoded to H.264 and
joined to its own reverse, so it loops forward-and-back natively (38 s, 1920x1080,
about 14 MB). Upload it to `https://blizticvids.b-cdn.net/wakevideos/wake-hero-loop.mp4`,
or set `VITE_HERO_VIDEO_URL` to wherever it lives. The previous frame-capture
boomerang code is gone: it held every frame in memory (several GB for this clip).
The paper (white with a light neutral grain) is a sheet that scrolls with the page over the pinned video
(`.paper-sheet` in `src/components/story.css`): clear where the story begins,
then one smooth curve through 60% at the timeline and 75% at the alignment gap,
solid from the top of the orb section down.

## Scale system (proportional sizing)

The whole site is sized in `rem`, and the root font size tracks the window width
(see the SCALE SYSTEM block at the top of `src/index.css`):

| Layout  | Window      | Drawn at | 1rem                              |
|---------|-------------|----------|-----------------------------------|
| Desktop | ≥1100px     | 1440px   | `100vw / 90` (no limit)           |
| Tablet  | 600–1099px  | 768px    | `100vw / 48`, held to 15.2–19.2px |
| Phone   | <600px      | 390px    | `100vw / 24.375`, at most 19.2px  |

- Write new sizes in rem (16px at the design width = 1rem). Values that differ by
  layout use `calc((var(--isD) * D + var(--isT) * T + var(--isP) * P) * 0.0625rem)`.
- Sizes drawn in script (canvas strokes, label fonts, tile positions) multiply by
  `uiScale()` from `src/lib/scale.ts`.
- `useOpticalSizePin` keeps Fraunces on the same optical cut at every scale, so
  headings look identical on a laptop and a 4K screen.
- Breakpoints: 1100px (desktop layout) and 600px (phone layout). Layout checks in
  script use `isDesktopLayout()`.

## Wake Lite campaign page (Dec 2026)

The page at `/lite` is documented in `HANDOFF-LITE.md`. It has its own entry point and
its own styles; the home page source was not changed.
