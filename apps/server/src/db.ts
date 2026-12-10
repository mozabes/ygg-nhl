import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Broadcast, Game, GameState, Highlight, HighlightMatch, Standing, TeamBox } from '@ygg-nhl/shared';
import { env } from './env';

/**
 * The current season lives in one SQLite file (node:sqlite, no native build). It is rebuilt from
 * the source if lost: `npm run backfill`. A finished game is never rewritten once its box is in.
 */
mkdirSync(dirname(env.DB_PATH), { recursive: true });
export const db = new DatabaseSync(env.DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    season INTEGER NOT NULL,
    season_type INTEGER NOT NULL,
    start TEXT NOT NULL,
    day TEXT NOT NULL,
    home TEXT NOT NULL,
    away TEXT NOT NULL,
    home_score INTEGER,
    away_score INTEGER,
    state TEXT NOT NULL,
    detail TEXT NOT NULL,
    home_lines TEXT NOT NULL DEFAULT '[]',
    away_lines TEXT NOT NULL DEFAULT '[]',
    home_record TEXT,
    away_record TEXT,
    venue TEXT,
    broadcasts TEXT NOT NULL DEFAULT '[]',
    note TEXT,
    box_done INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS games_day ON games (day);
  CREATE INDEX IF NOT EXISTS games_home ON games (season, home);
  CREATE INDEX IF NOT EXISTS games_away ON games (season, away);
  CREATE TABLE IF NOT EXISTS team_box (
    game_id TEXT NOT NULL REFERENCES games (id),
    team TEXT NOT NULL,
    stats TEXT NOT NULL,
    groups TEXT NOT NULL DEFAULT '[]',
    PRIMARY KEY (game_id, team)
  );
  CREATE TABLE IF NOT EXISTS highlights (
    game_id TEXT NOT NULL REFERENCES games (id),
    kind TEXT NOT NULL,
    video_id TEXT NOT NULL,
    title TEXT NOT NULL,
    published TEXT NOT NULL,
    PRIMARY KEY (game_id, kind)
  );
  -- every channel upload we have seen, matched or not, so the matcher can be improved and
  -- re-run without spending API quota
  CREATE TABLE IF NOT EXISTS yt_uploads (
    video_id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    published TEXT NOT NULL
  );
  -- one row per team per day; the row is the Standing as JSON (its columns are the sport's)
  CREATE TABLE IF NOT EXISTS standings (
    day TEXT NOT NULL,
    team TEXT NOT NULL,
    row TEXT NOT NULL,
    PRIMARY KEY (day, team)
  );
`);


type Row = Record<string, string | number | null>;

const toGame = (r: Row): Game => ({
  id: String(r.id),
  season: Number(r.season),
  seasonType: Number(r.season_type),
  start: String(r.start),
  day: String(r.day),
  home: String(r.home),
  away: String(r.away),
  homeScore: r.home_score === null ? null : Number(r.home_score),
  awayScore: r.away_score === null ? null : Number(r.away_score),
  state: r.state as GameState,
  detail: String(r.detail),
  homeLines: JSON.parse(String(r.home_lines)) as number[],
  awayLines: JSON.parse(String(r.away_lines)) as number[],
  homeRecord: r.home_record === null ? null : String(r.home_record),
  awayRecord: r.away_record === null ? null : String(r.away_record),
  venue: r.venue === null ? null : String(r.venue),
  broadcasts: JSON.parse(String(r.broadcasts)) as Broadcast[],
  note: r.note === null || r.note === undefined ? null : String(r.note),
  highlight: r.highlight ? String(r.highlight) : null,
});

/** Every game read goes through this, so each one carries its highlight id. */
const GAME = `SELECT g.*, (SELECT video_id FROM highlights h WHERE h.game_id = g.id AND h.kind = 'full') AS highlight FROM games g`;

const upsert = db.prepare(`
  INSERT INTO games (id, season, season_type, start, day, home, away, home_score, away_score, state, detail,
                     home_lines, away_lines, home_record, away_record, venue, broadcasts, note, updated_at)
  VALUES (:id, :season, :seasonType, :start, :day, :home, :away, :homeScore, :awayScore, :state, :detail,
          :homeLines, :awayLines, :homeRecord, :awayRecord, :venue, :broadcasts, :note, :now)
  ON CONFLICT (id) DO UPDATE SET
    season = excluded.season, season_type = excluded.season_type, start = excluded.start, day = excluded.day,
    home = excluded.home, away = excluded.away, home_score = excluded.home_score, away_score = excluded.away_score,
    state = excluded.state, detail = excluded.detail, home_lines = excluded.home_lines, away_lines = excluded.away_lines,
    home_record = excluded.home_record, away_record = excluded.away_record, venue = excluded.venue,
    -- keep the last broadcast list we saw if the source drops it after the game
    broadcasts = CASE WHEN excluded.broadcasts = '[]' THEN games.broadcasts ELSE excluded.broadcasts END,
    note = COALESCE(excluded.note, games.note),
    updated_at = excluded.updated_at
  -- a boxed game is final and frozen, except that a note it never had may be added
  WHERE games.box_done = 0 OR (games.note IS NULL AND excluded.note IS NOT NULL)
`);

export function saveGames(games: Game[]): void {
  const now = new Date().toISOString();
  db.exec('BEGIN');
  try {
    for (const g of games) {
      upsert.run({
        id: g.id, season: g.season, seasonType: g.seasonType, start: g.start, day: g.day, home: g.home, away: g.away,
        homeScore: g.homeScore, awayScore: g.awayScore, state: g.state, detail: g.detail,
        homeLines: JSON.stringify(g.homeLines), awayLines: JSON.stringify(g.awayLines),
        homeRecord: g.homeRecord, awayRecord: g.awayRecord, venue: g.venue,
        broadcasts: JSON.stringify(g.broadcasts), note: g.note, now,
      });
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export const gamesOnDay = (day: string): Game[] =>
  (db.prepare(`${GAME} WHERE g.day = ? ORDER BY g.start, g.id`).all(day) as Row[]).map(toGame);

/** The first day after `day` that has games, or null at the end of the stored schedule. */
export const nextGameDay = (day: string): string | null =>
  ((db.prepare('SELECT MIN(day) AS d FROM games WHERE day > ?').get(day) as Row)?.d as string | null) ?? null;

export const gamesForTeam = (team: string, season: number): Game[] =>
  (db.prepare(`${GAME} WHERE g.season = ? AND g.season_type <> 1 AND (g.home = ? OR g.away = ?) ORDER BY g.start`).all(season, team, team) as Row[]).map(toGame);

export function gameById(id: string): Game | null {
  const r = db.prepare(`${GAME} WHERE g.id = ?`).get(id) as Row | undefined;
  return r ? toGame(r) : null;
}

/** Finished games whose box we haven't fetched yet. */
export const gamesNeedingBox = (): string[] =>
  (
    db.prepare(`SELECT id FROM games WHERE state = 'post' AND detail NOT LIKE 'Postponed%' AND detail NOT LIKE 'Canceled%'
                  AND box_done = 0 ORDER BY start`).all() as Row[]
  ).map((r) => String(r.id));

export function saveBox(gameId: string, box: TeamBox[]): void {
  const ins = db.prepare('INSERT OR REPLACE INTO team_box (game_id, team, stats, groups) VALUES (?, ?, ?, ?)');
  db.exec('BEGIN');
  for (const b of box) ins.run(gameId, b.team, JSON.stringify(b.stats), JSON.stringify(b.groups));
  db.prepare('UPDATE games SET box_done = 1 WHERE id = ?').run(gameId);
  db.exec('COMMIT');
}

export const boxFor = (gameId: string): TeamBox[] =>
  (db.prepare('SELECT team, stats, groups FROM team_box WHERE game_id = ?').all(gameId) as Row[]).map((r): TeamBox => ({
    team: String(r.team),
    stats: JSON.parse(String(r.stats)) as Record<string, string>,
    groups: JSON.parse(String(r.groups)) as TeamBox['groups'],
  }));

export function saveStandings(day: string, rows: Standing[]): void {
  const ins = db.prepare('INSERT OR REPLACE INTO standings (day, team, row) VALUES (?, ?, ?)');
  db.exec('BEGIN');
  for (const s of rows) ins.run(day, s.team, JSON.stringify(s));
  db.exec('COMMIT');
}

/** The snapshot for a day, or the latest one at or before it. */
export function standingsAt(day?: string): { day: string | null; rows: Standing[] } {
  const at = (
    day
      ? db.prepare('SELECT MAX(day) AS d FROM standings WHERE day <= ?').get(day)
      : db.prepare('SELECT MAX(day) AS d FROM standings').get()
  ) as Row;
  if (!at?.d) return { day: null, rows: [] };
  const rows = (db.prepare('SELECT row FROM standings WHERE day = ?').all(at.d) as Row[])
    .map((r) => JSON.parse(String(r.row)) as Standing)
    .sort((a, b) => a.seed - b.seed);
  return { day: String(at.d), rows };
}

export const lastStandingsDay = (): string | null =>
  ((db.prepare('SELECT MAX(day) AS d FROM standings').get() as Row)?.d as string | null) ?? null;

/** Attaches a matched YouTube upload to its game. Returns false when no stored game matches. */
export function saveHighlight(m: HighlightMatch, u: { videoId: string; title: string; published: string }): boolean {
  // Titles don't reliably put the home team second, so the pair is matched either way round.
  const g = db.prepare('SELECT id FROM games WHERE day = ? AND ((home = ? AND away = ?) OR (home = ? AND away = ?))').get(m.day, m.home, m.away, m.away, m.home) as Row | undefined;
  if (!g) return false;
  db.prepare('INSERT OR REPLACE INTO highlights (game_id, kind, video_id, title, published) VALUES (?, ?, ?, ?, ?)').run(String(g.id), m.kind, u.videoId, u.title, u.published);
  return true;
}

export const highlightsFor = (gameId: string): Highlight[] =>
  (db.prepare("SELECT kind, video_id, title FROM highlights WHERE game_id = ? ORDER BY kind = 'extended'").all(gameId) as Row[]).map((r) => ({
    videoId: String(r.video_id),
    kind: r.kind as Highlight['kind'],
    title: String(r.title),
  }));

/** The earliest day with a finished game that has no full highlights yet: how far back to look. */
export const oldestMissingHighlightDay = (): string | null =>
  ((db.prepare(`SELECT MIN(day) AS d FROM games g WHERE state = 'post' AND season_type <> 1
                AND NOT EXISTS (SELECT 1 FROM highlights h WHERE h.game_id = g.id AND h.kind = 'full')`).get() as Row)?.d as string | null) ?? null;

/** Stores uploads; returns how many were new. */
export function saveUploads(list: { videoId: string; title: string; published: string }[]): number {
  const ins = db.prepare('INSERT OR IGNORE INTO yt_uploads (video_id, title, published) VALUES (?, ?, ?)');
  let n = 0;
  db.exec('BEGIN');
  for (const u of list) n += Number(ins.run(u.videoId, u.title, u.published).changes);
  db.exec('COMMIT');
  return n;
}

export const allUploads = (): { videoId: string; title: string; published: string }[] =>
  (db.prepare('SELECT video_id, title, published FROM yt_uploads ORDER BY published').all() as Row[]).map((r) => ({
    videoId: String(r.video_id),
    title: String(r.title),
    published: String(r.published),
  }));

export const oldestUpload = (): string | null =>
  ((db.prepare('SELECT MIN(published) AS p FROM yt_uploads').get() as Row)?.p as string | null) ?? null;

/** Finished regular-season/playoff games with no full highlights, oldest first. */
export const gamesMissingHighlights = (): { id: string; day: string; away: string; home: string }[] =>
  (db.prepare(`SELECT id, day, away, home FROM games g WHERE state = 'post' AND season_type <> 1 AND detail NOT LIKE 'Postponed%'
               AND NOT EXISTS (SELECT 1 FROM highlights h WHERE h.game_id = g.id AND h.kind = 'full') ORDER BY day`).all() as Row[]).map((r) => ({
    id: String(r.id), day: String(r.day), away: String(r.away), home: String(r.home),
  }));

export const countFinishedGames = (): number =>
  Number((db.prepare(`SELECT COUNT(*) AS n FROM games WHERE state = 'post' AND season_type <> 1 AND detail NOT LIKE 'Postponed%'`).get() as Row).n);

