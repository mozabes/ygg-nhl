/**
 * ygg-nhl's web app: what the shared pages (@mozabes/ygg-sports/ui) need to know about the NHL.
 */
import type { BracketEntrant } from '@mozabes/ygg-sports';
import type { StandingsTable, UiLeague } from '@mozabes/ygg-sports/ui';
import {
  BOX_STATS, classify, DIVISIONS, gameTag, MARKETS, periodName, resolveWatch, seasonFor, seasonLabel, serviceLabel, SERVICES, TEAMS,
  type Game, type ServiceId, type Standing,
} from '@ygg-nhl/shared';
import { prefs } from './lib/prefs';
import * as theme from './lib/theme';

/** Points percentage: points over points available. */
const pct = (s: Standing) => (s.gp === 0 ? '.000' : (s.points / (s.gp * 2)).toFixed(3).replace(/^0/, ''));
const diff = (s: Standing) => (s.gf - s.ga > 0 ? `+${s.gf - s.ga}` : String(s.gf - s.ga));
const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`;
const CONFS = ['East', 'West'] as const;

/** Player columns to show for each box-score group, by the source's labels, with the heading to print. */
const SKATERS: [string, string][] = [['G', 'G'], ['A', 'A'], ['+/-', '+/-'], ['S', 'SOG'], ['HT', 'HIT'], ['BS', 'BLK'], ['FO%', 'FO%'], ['PIM', 'PIM'], ['TOI', 'TOI']];
const GOALIES: [string, string][] = [['SA', 'SA'], ['GA', 'GA'], ['SV', 'SV'], ['SV%', 'SV%'], ['TOI', 'TOI'], ['PIM', 'PIM']];

/**
 * The NHL bracket by division: each division's top three, then two wild cards. In bracket positions
 * (1 v 8, 4 v 5 | 2 v 7, 3 v 6): the better division winner (1) gets the second wild card (8) and its
 * division's 2nd and 3rd meet (4 v 5); the other division winner (2) gets the first wild card (7).
 */
function nhlEntrants(rows: Standing[]): BracketEntrant[] {
  const own = [...rows].filter((r) => r.seed > 0).sort((a, b) => a.seed - b.seed);
  const divs = [...new Set(own.map((r) => r.division))].map((d) => own.filter((r) => r.division === d).slice(0, 3));
  if (divs.length !== 2 || divs.some((d) => d.length < 3)) return [];
  divs.sort((a, b) => a[0]!.seed - b[0]!.seed);
  const top = new Set(divs.flat().map((r) => r.team));
  const wild = own.filter((r) => !top.has(r.team)).slice(0, 2);
  const [a, b] = divs as [Standing[], Standing[]];
  const div = (r: Standing, n: number) => ({ team: r.team, seed: r.seed, label: `${r.division[0]}${n}` });
  return [
    { ...div(a[0]!, 1), pos: 1 }, { ...div(a[1]!, 2), pos: 4 }, { ...div(a[2]!, 3), pos: 5 },
    { ...div(b[0]!, 1), pos: 2 }, { ...div(b[1]!, 2), pos: 3 }, { ...div(b[2]!, 3), pos: 6 },
    ...wild.map((r, i) => ({ team: r.team, seed: r.seed, label: `WC${i + 1}`, pos: i === 0 ? 7 : 8 })),
  ];
}

export const league: UiLeague<Game, Standing, ServiceId> = {
  id: 'ygg-nhl',
  name: 'NHL',
  highlightsFrom: 'the NHL',
  schedule: 'day',
  teams: TEAMS,
  teamGroups: CONFS.map((c) => ({ label: c, teams: TEAMS.filter((t) => t.conf === c) })),
  seasonFor,
  seasonLabel,
  days: { today: 'Tonight', yesterday: 'Last night', tomorrow: 'Tomorrow' },
  neighbors: 'today',
  watch: {
    resolve: resolveWatch,
    services: SERVICES,
    markets: MARKETS,
    marketHelp: 'Games of teams in your market are blacked out on ESPN+ and shown on local channels and streams instead.',
    classify,
    serviceLabel,
    postedHint: 'Broadcasters are usually posted the day before or the day of the game.',
  },
  prefs,
  theme,
  game: {
    tag: gameTag,
    periods: { min: 3, name: (i, total, g) => periodName(i, total, /SO/.test(g.detail)) },
    boxStats: BOX_STATS,
    playerColumns: (g) => (/goal/i.test(g.name) ? GOALIES : SKATERS),
    // A loss after regulation is worth a point: OTL (overtime) or SOL (shootout).
    result: (g, us, them) => (us > them ? 'W' : /SO/.test(g.detail) ? 'SOL' : /OT/.test(g.detail) ? 'OTL' : 'L'),
    highlightLabel: (h) => `${h.kind === 'extended' ? 'Extended highlights' : 'Full game highlights'} on YouTube`,
  },
  standings: {
    views: [
      { id: 'division', label: 'Division' },
      { id: 'wildcard', label: 'Wild card' },
    ],
    sections: (rows, view) =>
      CONFS.map((conf) => {
        const divs = DIVISIONS.filter((d) => d.conf === conf);
        if (view === 'division') {
          return { title: conf, tables: divs.map((d): StandingsTable<Standing> => ({ title: d.division, rows: rows.filter((r) => r.division === d.division), cut: 3 })) };
        }
        // The wild-card picture: each division's top three, then everyone else in the conference by seed.
        const top = divs.map((d) => ({ title: d.division, rows: rows.filter((r) => r.division === d.division).slice(0, 3) }));
        const inTop = new Set(top.flatMap((x) => x.rows.map((r) => r.team)));
        return { title: conf, tables: [...top, { title: 'Wild card', rows: rows.filter((r) => r.conf === conf && !inTop.has(r.team)), cut: 2 }] };
      }),
    rank: 'place',
    teamLabel: 'name',
    columns: [
      { label: 'GP', value: (s) => s.gp },
      { label: 'W', value: (s) => s.wins },
      { label: 'L', value: (s) => s.losses },
      { label: 'OT', value: (s) => s.otl },
      { label: 'PTS', value: (s) => s.points, strong: true },
      { label: 'P%', value: pct },
      { label: 'RW', value: (s) => s.rw },
      { label: 'GF', value: (s) => s.gf },
      { label: 'GA', value: (s) => s.ga },
      { label: 'Diff', value: diff },
      { label: 'Home', value: (s) => s.home },
      { label: 'Road', value: (s) => s.road },
      { label: 'L10', value: (s) => s.lastTen },
      { label: 'Strk', value: (s) => s.streak },
    ],
    footnote: (view) =>
      `${view === 'division'
        ? 'Heavy rule: the top three in each division make the playoffs.'
        : 'Each division’s top three make the playoffs, and so do the two best of the rest in each conference (heavy rule).'} Two points a win, one for an overtime or shootout loss (OT). RW: regulation wins, the first tiebreaker.`,
    teamSummary: (abbr, s, rows) => {
      const t = TEAMS.find((x) => x.abbr === abbr);
      if (!s || !t) return t ? `${t.division} Division` : '';
      const place = rows.filter((r) => r.division === s.division).findIndex((r) => r.team === abbr) + 1;
      return `${s.wins}–${s.losses}–${s.otl} · ${s.points} pts · ${ordinal(place)} in the ${t.division} · ${s.streak}`;
    },
  },
  bracket: {
    title: 'Playoffs',
    spec: {
      sides: ['East', 'West'],
      rounds: [{ name: 'First Round', bestOf: 7 }, { name: 'Second Round', bestOf: 7 }, { name: 'Conference Final', bestOf: 7 }],
      final: { name: 'Stanley Cup Final', bestOf: 7 },
      // ESPN's notes: "East 1st Round - Game 4", "West 2nd Round - Game 1", "East Final - Game 3", "Stanley Cup Final - Game 6".
      place(g) {
        if (/^Stanley Cup Final/.test(g.note ?? '')) return 'final';
        const m = /^(East|West) (1st Round|2nd Round|Final)/.exec(g.note ?? '');
        return m ? { side: m[1]!, round: ['1st Round', '2nd Round', 'Final'].indexOf(m[2]!) } : null;
      },
      entrants: (rows) => Object.fromEntries(CONFS.map((c) => [c, nhlEntrants(rows.filter((r) => r.conf === c))])),
    },
    note: 'Each division’s top three, plus two wild cards a conference. The better division winner plays the second wild card. Every round is best of seven; (H) is the home team in the next game.',
  },
  about: {
    why: 'The short version: I wanted one place that answers “when is the game, and where can I watch it?”',
    rant: 'The rant: regional networks folding into team apps and over-the-air stations, ESPN+ blackouts, national exclusives on ESPN, ABC and TNT, and listings posted the day of the game.',
    does: 'Follow your teams, say where you live and what you pay for, and every game tells you how you can watch it.',
    sources:
      'Schedules, scores, standings and box scores come from ESPN’s public data; highlights are the NHL’s own videos on YouTube. TV listings are whatever the schedule says, run through hand-written rules about who can see what. Nothing here is official.',
  },
};
