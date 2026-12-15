/** Shapes the server returns and the web app reads. */
import type { Conference, Division } from './teams';

import type { GameDetail as SportsGameDetail, StandingsResponse as SportsStandings } from '@mozabes/ygg-sports';

export type { Broadcast, BroadcastScope, Game, GameState, Highlight, PlayerGroup, PlayerLine, TeamBox } from '@mozabes/ygg-sports';
export type GameDetail = SportsGameDetail;
export type StandingsResponse = SportsStandings<Standing>;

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
