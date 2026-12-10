# ygg-nhl

What's on tonight, and where you can watch it. Follow your teams, tell it your TV market and the
services you pay for, and every game resolves to "ESPN+", "TNT", "blacked out, it's on MSG",
and so on. Division and wild-card standings, results, line scores and box scores.

```bash
cp .env.example .env
npm install
npm run backfill -- 2026-10-01   # this season so far
npm run dev                      # http://localhost:5197
```

See `CLAUDE.md` for the architecture and rules.
