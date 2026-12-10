# ygg-nhl — Claude Code context

NHL games, and an answer to **"where do I watch ___ tonight?"** Follow teams and they come first;
set your TV market and services and every game says how you can watch it. Standings (division and
wild card), scores, line scores, box scores and the NHL's YouTube highlights. Public, no accounts:
prefs in `localStorage`. Will live at `nhl.mikeobrien.io` (server 4004, web dev 5197; see
`ygg-platform/ports.md`); not deployed. Scaffolded from ygg-nba (same architecture, same rules).

## Commands

```bash
npm run dev            # server (:4004, syncs from ESPN) + web (:5197, LAN-reachable)
npm run sync           # yesterday through a week out, boxes, standings, the next slate, highlights
npm run backfill -- 2026-10-01 [2026-12-08]   # every day in a range, then boxes (slow, polite)
npm run highlights     # YouTube sync + coverage report (highlights:report = no API calls)
npm run typecheck && npx vitest run
npm run build && WEB_DIST=apps/web/dist npm start   # production: one process serves API + SPA
```

First run: `cp .env.example .env`, `npm install`, `npm run backfill -- <season start>`.

## How it works

- **Layout** as ygg-nba: `packages/shared` (teams, broadcasters, watch resolver, days, types,
  highlights matcher; TS source, no build), `apps/server` (Hono + node:sqlite; `espn.ts` is the
  only file that knows the source), `apps/web` (React 19 + Vite + react-router + TanStack Query + ygg-ui).
- **Teams:** NHL-style abbreviations (LAK, NJD, SJS, TBL, UTA, VGK) mapped from ESPN ids in
  `teams.ts`, with conference, division and TV market (New York has three teams, LA two).
- **The day is the Eastern date.** Season = the year it ends (2026–27 is 2027).
- **Where to watch** (`watch.ts`, `broadcasters.ts`, HAND-MAINTAINED): ESPN lists "ESPN+" as a
  national broadcast on nearly every game: that is the out-of-market package (`PASS`, rule flag
  `pass`), applied by the resolver only when the game is neither local nor a national exclusive.
  Exclusives: ESPN/ABC, TNT/truTV (HBO Max), Hulu. Locals: RSNs, team apps/Victory+ ("…+"),
  "Prime Video (Local)", Scripps Sports and other over-the-air stations. ESPN codes like "CARNHL"
  stand for a FanDuel Sports Network feed. Canadian TV isn't modelled (rarely listed). A game
  shown only on ESPN+ is treated as out-of-market (could be an exclusive). Unknown name on a game
  page → add a rule, with a test.
- **Standings:** ESPN `standings?level=3` (divisions), stored per day as JSON rows. Division view
  (top three above the heavy rule) and Wild card view (each division's top three, then the
  conference by ESPN seed, cut after two). Points %, regulation wins, GF/GA.
- **Box scores:** team stats (shots, PP, faceoffs, hits …) and player groups (Forwards, Defense,
  Goalies) with the columns in `apps/web/src/lib/box.ts`. Line score: 1st/2nd/3rd/OT/SO (`periodName`).
  Team-page results are W, L, OTL, SOL.
- **Highlights:** "Maple Leafs vs. Stars | NHL Highlights | Dec 9, 2026" (away first; preseason
  titles too; aliases like "Knights"). The pair is matched either way round. The NHL allows
  embedding. Quota handling as in ygg-nba (`quota.ts`, 2,000 of 10,000 units/day).
- **Offseason:** the full sync also saves ESPN's undated scoreboard (the next slate), so an empty
  Tonight can point at the next game day.
- **Look:** navy and white. `styles/theme.css` (tokens: white sheet, navy ink and accent, steel-blue thin rules; dark flips to a navy sheet with white ink;
  Saira Condensed / Saira / Roboto Mono, board-rounded controls), light by default.
  Layout is ygg-ui (Stack, Grid, Row `detail`, Section `divider="heavy"`, SimpleTable row markers);
  `styles/app.css` holds only the hockey-specific bits (scoreboard, team-stat comparison, feature cards).
- Logos: `apps/web/public/logos/<ABBR>.webp` + `-dark.webp`, 192px, from ESPN's NHL logo CDN.

## Rules (carried over from ygg-nba)

- **ygg-sports** (`../ygg-sports`, linked as a folder): dates, watch types (and for the NBA, MLB and NHL the
  out-of-market resolver), YouTube/quota/highlight sync, prefs and theme stores. Sport-independent code goes
  there, not here; after changing it, typecheck and test all four apps.
- **ygg-ui for everything** (`../ygg-ui`, linked as a folder; `npx --no-install ygg-ui docs <Name>`,
  `npx --no-install ygg-ui check apps/web/src` must stay clean). If ygg-ui lacks a look, add it to
  ygg-ui; no override rules in app CSS that reach inside components.
- ESPN's public JSON only, all parsing in `apps/server/src/espn.ts`, polite (~250 ms apart, poll only
  while live). A finished game with its box is never rewritten.
- A first visit with no settings shows every game with real broadcast listings; settings only personalize.
- Spacing generous but not airy; buttons in a row have gaps, never joined.
- No season player stats or player pages; per-game box lines only.
- **About page** (`/about`): sections marked `[Draft]` are Mike's to write.
