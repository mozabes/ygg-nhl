/**
 * The only file that knows about the data source: ESPN's public site JSON. It is unofficial, has
 * no SLA and can change shape, so everything is parsed defensively here and nowhere else. To
 * switch sources, write another file that returns the same shapes.
 */
import { easternDay, team, teamByEspnId, type Broadcast, type BroadcastScope, type Game, type GameState, type PlayerGroup, type PlayerLine, type Standing, type TeamBox } from '@ygg-nhl/shared';

const SPORT = 'hockey/nhl';
const BASE = 'https://site.api.espn.com/apis';
const HEADERS = { 'User-Agent': 'ygg-nhl/0.1 (personal schedule site)', Accept: 'application/json' };

/* eslint-disable @typescript-eslint/no-explicit-any -- untyped upstream JSON, narrowed below */
type Json = any;

async function get(path: string): Promise<Json> {
  const res = await fetch(`${BASE}${path}`, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`ESPN ${res.status} for ${path}`);
  return res.json();
}

const num = (v: unknown): number | null => {
  const n = Number(v);
  return v === undefined || v === null || v === '' || Number.isNaN(n) ? null : n;
};

function broadcasts(comp: Json): Broadcast[] {
  const geo: Json[] = comp.geoBroadcasts ?? [];
  if (geo.length > 0) {
    return geo
      .map((g): Broadcast | null => {
        const scope = String(g.market?.type ?? '').toLowerCase() as BroadcastScope;
        const name = String(g.media?.shortName ?? '').trim();
        if (!name || !['national', 'home', 'away'].includes(scope)) return null;
        // Radio ("ERADM" is ESPN Radio) isn't a way to watch.
        if (String(g.type?.shortName).toLowerCase() === 'radio') return null;
        return { scope, name, kind: String(g.type?.shortName).toLowerCase() === 'streaming' ? 'streaming' : 'tv' };
      })
      .filter((b): b is Broadcast => b !== null);
  }
  return ((comp.broadcasts ?? []) as Json[]).flatMap((b) =>
    ((b.names ?? []) as string[]).map((name): Broadcast => ({ scope: b.market as BroadcastScope, name, kind: 'tv' })),
  ).filter((b) => ['national', 'home', 'away'].includes(b.scope));
}

function toGame(ev: Json): Game | null {
  const comp = ev.competitions?.[0];
  if (!comp) return null;
  const side = (ha: 'home' | 'away') => comp.competitors?.find((c: Json) => c.homeAway === ha);
  const h = side('home');
  const a = side('away');
  const home = teamByEspnId(String(h?.team?.id));
  const away = teamByEspnId(String(a?.team?.id));
  // All-Star games and exhibitions against non-NHL teams have no mapping: skip them.
  if (!home || !away) return null;
  const state = (ev.status?.type?.state ?? 'pre') as GameState;
  const lines = (c: Json) => ((c?.linescores ?? []) as Json[]).map((l) => num(l.value ?? l.displayValue) ?? 0);
  // NHL records are "ytd" ("15-12-5"); other sports call it "total".
  const record = (c: Json) => ((c?.records ?? []) as Json[]).find((r) => r.type === 'total' || r.type === 'ytd')?.summary ?? null;
  const start = new Date(ev.date).toISOString();
  return {
    id: String(ev.id),
    season: Number(ev.season?.year),
    seasonType: Number(ev.season?.type ?? 2),
    start,
    day: easternDay(start),
    home: home.abbr,
    away: away.abbr,
    homeScore: state === 'pre' ? null : num(h?.score),
    awayScore: state === 'pre' ? null : num(a?.score),
    state,
    detail: String(ev.status?.type?.shortDetail ?? ev.status?.type?.description ?? ''),
    homeLines: lines(h),
    awayLines: lines(a),
    homeRecord: record(h),
    awayRecord: record(a),
    venue: comp.venue?.fullName ?? null,
    broadcasts: broadcasts(comp),
    note: ((comp.notes ?? []) as Json[]).map((n) => String(n.headline ?? '')).find(Boolean) ?? null,
    highlight: null,
  };
}

/** Every game on one Eastern day (YYYY-MM-DD). ESPN takes one date per request. */
export async function scoreboard(day: string): Promise<Game[]> {
  const data = await get(`/site/v2/sports/${SPORT}/scoreboard?dates=${day.replaceAll('-', '')}`);
  return ((data.events ?? []) as Json[]).map(toGame).filter((g): g is Game => g !== null);
}

/** With no date, ESPN answers with the current or next slate: how the offseason finds its next game day. */
export async function nextSlate(): Promise<Game[]> {
  const data = await get(`/site/v2/sports/${SPORT}/scoreboard`);
  return ((data.events ?? []) as Json[]).map(toGame).filter((g): g is Game => g !== null);
}

const GROUP_NAMES: Record<string, string> = { forwards: 'Forwards', defenses: 'Defense', skaters: 'Skaters', goalies: 'Goalies', batting: 'Batting', pitching: 'Pitching' };

function playerGroups(group: Json): PlayerGroup[] {
  return ((group?.statistics ?? []) as Json[])
    .map((g): PlayerGroup => ({
      name: GROUP_NAMES[String(g.type ?? g.name ?? '')] ?? String(g.text ?? g.type ?? g.name ?? ''),
      labels: ((g.labels ?? []) as unknown[]).map(String),
      totals: ((g.totals ?? []) as unknown[]).map(String),
      players: ((g.athletes ?? []) as Json[]).map(
        (a): PlayerLine => ({
          id: String(a.athlete?.id ?? ''),
          name: String(a.athlete?.displayName ?? ''),
          short: String(a.athlete?.shortName ?? a.athlete?.displayName ?? ''),
          jersey: String(a.athlete?.jersey ?? ''),
          pos: String(a.position?.abbreviation ?? a.athlete?.position?.abbreviation ?? ''),
          starter: Boolean(a.starter),
          dnp: Boolean(a.didNotPlay) || ((a.stats ?? []) as unknown[]).length === 0,
          reason: a.reason ? String(a.reason) : null,
          stats: ((a.stats ?? []) as unknown[]).map(String),
        }),
      ),
    }))
    .filter((g) => g.players.length > 0);
}

/** Team totals and every player's line for a game (final or in progress). */
export async function teamBox(gameId: string): Promise<TeamBox[]> {
  const data = await get(`/site/v2/sports/${SPORT}/summary?event=${encodeURIComponent(gameId)}`);
  const groups = (data.boxscore?.players ?? []) as Json[];
  return ((data.boxscore?.teams ?? []) as Json[])
    .map((t): TeamBox | null => {
      const team = teamByEspnId(String(t.team?.id));
      if (!team) return null;
      const stats: Record<string, string> = {};
      for (const s of (t.statistics ?? []) as Json[]) {
        // Flat ("shotsTotal") or grouped ("batting" → hits, runs …, stored as "batting.hits").
        if (Array.isArray(s.stats)) for (const x of s.stats as Json[]) stats[`${s.name}.${x.name}`] = String(x.displayValue ?? '');
        else if (s.name) stats[s.name] = String(s.displayValue ?? '');
      }
      const group = groups.find((p) => String(p.team?.id) === team.espnId);
      return { team: team.abbr, stats, groups: playerGroups(group) };
    })
    .filter((b): b is TeamBox => b !== null);
}

/** Current standings by division, seeded the way ESPN seeds the conference (tiebreakers included). */
export async function standings(): Promise<Standing[]> {
  const data = await get(`/v2/sports/${SPORT}/standings?level=3`);
  const rows: Standing[] = [];
  for (const conf of (data.children ?? []) as Json[]) {
    for (const div of (conf.children ?? []) as Json[]) {
      for (const e of (div.standings?.entries ?? []) as Json[]) {
        const t = teamByEspnId(String(e.team?.id));
        if (!t) continue;
        const stat = (name: string) => ((e.stats ?? []) as Json[]).find((s) => s.name === name);
        const v = (name: string) => num(stat(name)?.value) ?? 0;
        const d = (name: string) => String(stat(name)?.displayValue ?? stat(name)?.summary ?? '');
        rows.push({
          team: t.abbr,
          conf: team(t.abbr)!.conf,
          division: team(t.abbr)!.division,
          seed: v('playoffSeed'),
          gp: v('gamesPlayed'),
          wins: v('wins'),
          losses: v('losses'),
          otl: v('otLosses') || v('overtimeLosses'),
          points: v('points'),
          rw: v('regWins'),
          gf: v('pointsFor'),
          ga: v('pointsAgainst'),
          streak: d('streak'),
          lastTen: d('Last Ten Games').replace(/,.*$/, ''),
          home: d('Home'),
          road: d('Road'),
        });
      }
    }
  }
  return rows;
}
