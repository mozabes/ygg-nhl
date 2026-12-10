import { TEAMS } from './teams';

/**
 * Matches NHL YouTube upload titles to games. The channel titles game highlights like
 *   "Maple Leafs vs. Stars | NHL Highlights | Dec 9, 2026"   (away first)
 * Anything else (clips, shorts, features) returns null. The team order isn't trusted: the game
 * is found by the pair and the date either way round.
 */
export interface HighlightMatch {
  away: string;
  home: string;
  /** The game's Eastern day, YYYY-MM-DD. */
  day: string;
  kind: 'full' | 'extended';
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Edit distance, for the channel's occasional typos. */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length]!;
}

/** Short names the channel uses now and then. */
const ALIASES: Record<string, string> = { knights: 'VGK', leafs: 'TOR', jackets: 'CBJ', wings: 'DET', habs: 'MTL', isles: 'NYI' };

/** Exact nickname (or city, or an alias) first; otherwise the single closest nickname within 2 edits. */
const byNick = (nick: string): string | undefined => {
  const n = nick.trim().toLowerCase().replace(/\s+/g, ' ');
  // A city names a team only when one team has it ("New York" doesn't).
  const cities = TEAMS.filter((t) => t.city.toLowerCase() === n);
  const exact = TEAMS.find((t) => t.name.toLowerCase() === n) ?? (cities.length === 1 ? cities[0] : undefined);
  if (exact) return exact.abbr;
  if (ALIASES[n]) return ALIASES[n];
  const close = TEAMS.map((t) => ({ abbr: t.abbr, d: distance(n, t.name.toLowerCase()) })).filter((x) => x.d <= 2);
  return close.length === 1 ? close[0]!.abbr : undefined;
};

export function matchHighlight(title: string): HighlightMatch | null {
  if (!/NHL (?:Preseason )?Highlights/i.test(title)) return null;
  const parts = title.split('|').map((p) => p.trim());
  const m = /^(?:EXTENDED:\s*)?(.+?)\s+(?:vs\.?|at|@)\s+(.+)$/i.exec(parts[0] ?? '');
  const d = /([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),\s+(\d{4})/.exec(parts[parts.length - 1] ?? '');
  if (!m || !d) return null;
  const away = byNick(m[1]!);
  const home = byNick(m[2]!);
  const month = MONTHS.indexOf(d[1]!.toLowerCase());
  if (!away || !home || away === home || month < 0) return null;
  const day = `${d[3]}-${String(month + 1).padStart(2, '0')}-${d[2]!.padStart(2, '0')}`;
  return { away, home, day, kind: /extended/i.test(title) ? 'extended' : 'full' };
}

/** The NHL's YouTube channel, and its uploads playlist (UC… → UU…). */
export const CHANNEL_ID = 'UCqFMzb-4AUf6WAIbl132QKA';
export const UPLOADS_PLAYLIST = `UU${CHANNEL_ID.slice(2)}`;
