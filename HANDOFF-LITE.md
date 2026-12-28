# Wake Lite page: handoff

The Wake Lite page lives at `/lite`. It is a second page in the same Vite project
(`lite/index.html` and `src/lite/`), with its own code, styles and graphics. It shares the
site's fonts and scale system and nothing else. The home page source was not changed; the only
existing files touched are `vite.config.ts` and `HANDOFF.md`.

## The one thing it cannot launch without

`MCP_URL` in `src/lite/lite.config.ts`: the public HTTPS address of the Wake Lite MCP server.
While it is empty, the connect menu opens but says connections are not open yet.

What the server needs, from the agents' own documentation:

- A public `https://` address on the standard port, using the Streamable HTTP transport.
- If people must sign in: OAuth with Dynamic Client Registration, or several agents will ask
  users for technical credentials. No sign-in at all is the fewest clicks.
- To count real installs, count connections on the server. The page only knows what people click.

## Publish

1. Set `MCP_URL`.
2. Run `supabase/migrations/20261224000000_lite_contacts.sql` on the site's Supabase project.
   It stores the optional email. To go without it, set `OFFER_UPDATES` to `false`.
3. Add the `/privacy` page, which the footer and the email field link to.
4. `npm install`, `npm run typecheck`, `npm run build`, deploy as usual. Environment variables
   are unchanged. Never set `VITE_LITE_PREVIEW` in production.
5. Connect from every agent in the menu once, against the live server. Remove any that fail.

If the host rewrites every address to the home page, exempt `/lite`.

## The connect menu

Agents are listed in `CLIENTS` in `lite.config.ts`.

| Agent | What a click does |
|---|---|
| Claude | Opens the agent with Wake Lite already filled in |
| ChatGPT, Gemini, Copilot Studio, Grok | Shows the steps, then copies the address and opens the right page |
| Muse | Copies a ready-written message to paste into a Muse chat, which is how Muse adds connections |
| Different agent | Gives the address, a settings file, a terminal command and a note for a teammate |

These products change their menus often. Recheck the steps every month or so.
`/lite#connect` opens the menu straight away, for emails and outreach.

## How the visuals work

- `components/Heart.tsx` draws the two balls, around any element marked `data-heart`.
- `components/Strands.tsx` draws the strands and the sky. Each strand is one unbroken curve from a
  loop of the first ball to a loop of the last, with a route, pace and sway of its own (`own()`
  gives each its steady random numbers). Its canvas travels with the page, so strands cannot slip
  against the content while scrolling.
- Balls of data travel along the strands: `BEADS` is the distance between them. `OUTPOSTS` lists
  the unseen balls beside the page that strands fork away to: how far down, and which side.
- `data-flow="part"` or `"veil"` on text: strands fade to a trace behind it. `data-flow="hold"`: the
  nearest strands are drawn in through the `data-catch` elements inside; `data-lit` (0 to 1)
  brightens them there.
- Turning Wake on sends one wave of light across the page from the switch (`PULSE`, drawn in
  `components/Strands.tsx`; `CROSSING` is its length in seconds). It sits behind the content, lights
  the strands as it passes, has no outline, and never repeats by itself. Off for reduced motion.
- `components/Lite.tsx` is the product mark: Wake with a small raised Lite tag, silver over
  dark or purple and purple over light. Use `<Lite />`, or
  `<Named>` around copy that contains the name. The connect steps keep it as plain words, because
  people type it there or match it against what their agent shows.
- `components/Weave.tsx` shows what Wake does, between the Input signals box and the People and
  Technology boxes. Off: threads run as waves out of phase, at full height
  all the way across, past the switch. On: they fall into step, draw in, pass through it and are
  delivered. Threads never loop back and only a few are bright: keep it that way, or
  the chaos turns into a scribble. It switches itself on once, then the switch is the visitor's. It
  says Wake, not Wake Lite, on purpose: Wake Lite does not read an organization's data. `lite_switch`
  carries `by`: `page` when it played itself, `visitor` when someone pressed it. Count only `visitor`
  as engagement.
- `data-clear` beside `data-flow="part"` keeps the page's own strands almost entirely out of a block.
- `components/Scopes.tsx` draws Wake Lite, Wake and Wake Pro. The balls inside Pro are always the size of Wake. `lib/ball.ts` draws every small ball.
- `<Sky at bg ink>` sets the background and strand colours at a height within its section. Sections
  have no backgrounds of their own, so everything between two marks is a blend.
- Everything holds still for visitors who ask their device for reduced motion.

## Other settings

`HERO`: one opening message per ad, chosen with `?a=` (`test`, `access`, `missing`, `confidence`,
`introduction`). `FIRST_QUESTION`: offered once someone is connected. `EVIDENCE`: verified side-by-side runs;
the section stays hidden until there is one.

Example link: `/lite?a=test&utm_source=linkedin&utm_medium=paid&utm_campaign=lite-launch&utm_content=ad-1`

## Events

Pushed to `window.dataLayer`, ready for Google Tag Manager. No analytics tool is installed, so
nothing leaves the browser yet. Emails, questions and answers are never included.

`lite_page_view`, `lite_section_view`, `lite_switch`, `lite_connect_open`, `lite_client_select`,
`lite_client_open`, `lite_address_copy`, `lite_connect_confirm`, `lite_second_answer`,
`lite_wake_interest`, `lite_updates_submit`, `lite_updates_error`

`lite_connect_confirm` and `lite_second_answer` are what the person tells us, not product readings.

## Preview build

`VITE_LITE_PREVIEW=1 npm run build && npm run preview`, then open `/lite/`. It uses a stand-in
address and saves nothing.
