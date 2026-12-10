/** The NHL day is the Eastern calendar date: a 10:30 PM ET puck drop in LA still belongs to that day. */

export { addDays, easternDay, isDay } from '@mozabes/ygg-sports';

/** ESPN's season year is the year it ends: 2026–27 is 2027. Seasons turn over in August. */
export function seasonFor(day: string): number {
  const [y, m] = day.split('-').map(Number) as [number, number];
  return m >= 8 ? y + 1 : y;
}

export const seasonLabel = (season: number): string => `${season - 1}–${String(season).slice(2)}`;
