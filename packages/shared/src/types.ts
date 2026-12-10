/** Shapes the server returns and the web app reads. */
import type { Conference, Division } from './teams';

export type GameState = 'pre' | 'in' | 'post';

/** Who a broadcast is for: the whole country, or the home or away team's market. */
export type BroadcastScope = 'national' | 'home' | 'away';

export interface Broadcast {
  scope: BroadcastScope;
  /** The name as the source gives it, e.g. "ESPN+", "TNT", "Scripps Sports", "MSG". */
  name: string;
  kind: 'tv' | 'streaming';
}

export interface Game {
  id: string;
  season: number;
  /** 1 preseason, 2 regular season, 3 playoffs (ESPN's numbering). */
  seasonType: number;
  /** ISO time of puck drop, UTC. */
  start: string;
  /** The day it belongs to (Eastern date), YYYY-MM-DD. */
  day: string;
  home: string;
  away: string;
  homeScore: number | null;
  awayScore: number | null;
  state: GameState;
  /** "Final", "Final/OT", "Final/SO", "2nd 5:42", "Postponed". */
  detail: string;
  /** Goals per period, home and away. Overtime is period 4 (more in the playoffs), a shootout the last. */
  homeLines: number[];
  awayLines: number[];
  homeRecord: string | null;
  awayRecord: string | null;
  venue: string | null;
  broadcasts: Broadcast[];
  /** ESPN's note on the game, e.g. "Winter Classic", "East 1st Round - Game 3"; null for most games. */
  note: string | null;
  /** YouTube video id of the NHL's game highlights, once posted. */
  highlight: string | null;
}

export interface Highlight {
  videoId: string;
  kind: 'full' | 'extended';
  title: string;
}

/** One player's line in one game. `stats` follows its group's `labels`. */
export interface PlayerLine {
  id: string;
  name: string;
  short: string;
  jersey: string;
  pos: string;
  starter: boolean;
  /** Didn't play; `reason` says why. */
  dnp: boolean;
  reason: string | null;
  stats: string[];
}

/** A set of player lines that share columns: forwards, defense, goalies. */
export interface PlayerGroup {
  name: string;
  labels: string[];
  players: PlayerLine[];
  totals: string[];
}

/** One team's box for one game. Team values are as displayed ("28", "40.0"). */
export interface TeamBox {
  team: string;
  stats: Record<string, string>;
  groups: PlayerGroup[];
}

export interface GameDetail extends Game {
  box: TeamBox[];
  highlights: Highlight[];
}

export interface Standing {
  team: string;
  conf: Conference;
  division: Division;
  /** ESPN's conference seed, tiebreakers included (1–16). */
  seed: number;
  gp: number;
  wins: number;
  losses: number;
  otl: number;
  points: number;
  /** Regulation wins, the first tiebreaker. */
  rw: number;
  gf: number;
  ga: number;
  streak: string;
  lastTen: string;
  home: string;
  road: string;
}

export interface StandingsResponse {
  /** The day the snapshot was taken (Eastern), or null before the first one. */
  day: string | null;
  rows: Standing[];
}

/** Box stats shown on a game page, in order, with their labels. */
export const BOX_STATS: readonly { key: string; label: string; lowerIsBetter?: boolean }[] = [
  { key: 'shotsTotal', label: 'Shots' },
  { key: 'powerPlayGoals', label: 'Power-play goals' },
  { key: 'powerPlayOpportunities', label: 'Power plays' },
  { key: 'powerPlayPct', label: 'Power play %' },
  { key: 'shortHandedGoals', label: 'Short-handed goals' },
  { key: 'faceoffsWon', label: 'Faceoffs won' },
  { key: 'faceoffPercent', label: 'Faceoff %' },
  { key: 'hits', label: 'Hits' },
  { key: 'blockedShots', label: 'Blocked shots' },
  { key: 'takeaways', label: 'Takeaways' },
  { key: 'giveaways', label: 'Giveaways', lowerIsBetter: true },
  { key: 'penaltyMinutes', label: 'Penalty minutes', lowerIsBetter: true },
];

/** "1st", "2nd", "3rd", "OT", "2OT", "SO" for a line score column. `shootout` marks the last column. */
export function periodName(i: number, total: number, shootout: boolean): string {
  if (shootout && i === total - 1) return 'SO';
  if (i < 3) return ['1st', '2nd', '3rd'][i]!;
  return i === 3 ? 'OT' : `${i - 2}OT`;
}

/** A short tag for a game ESPN notes (playoffs, outdoor games); null for ordinary games. */
export function gameTag(g: { note: string | null; seasonType?: number }): string | null {
  const n = g.note?.trim();
  if (!n) return null;
  return n.length > 40 ? `${n.slice(0, 38)}…` : n;
}
