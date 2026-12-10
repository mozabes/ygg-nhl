import { classify, PASS, PASS_LABEL, POSTSEASON_EXCLUSIVE, type ServiceId } from './broadcasters';
import { teamsInMarket } from './teams';
import type { Broadcast } from './types';

/** What the viewer has told us. Kept in the browser, never on the server. */
export interface WatchPrefs {
  market: string | null;
  services: ServiceId[];
}

export interface WatchOption {
  /** What to show: the broadcaster's name, or the out-of-market package. */
  label: string;
  service: ServiceId;
  /** Why it applies: "National", "Local", "Out of market". */
  note: string;
}

export interface WatchResult {
  /** watch: you can see it. maybe: nothing posted yet, but the package probably works. none: not with your services. */
  status: 'watch' | 'maybe' | 'none';
  options: WatchOption[];
  /** Broadcasts that apply to you but need a service you don't have. */
  elsewhere: string[];
  /** One plain sentence for the card. */
  note: string;
}

interface GameLike {
  home: string;
  away: string;
  broadcasts: Broadcast[];
  /** 3 is the postseason (ESPN's numbering). */
  seasonType?: number;
}

/**
 * Resolves how this viewer can watch a game. The rules, simplified from the real ones:
 * - national broadcasts apply everywhere; the exclusive ones black the game out on the out-of-market package;
 * - a home or away broadcast applies only inside that team's market;
 * - the out-of-market package (listed by the source as a national broadcast) carries every game
 *   that is neither national-exclusive nor local to you.
 */
export function resolveWatch(game: GameLike, prefs: WatchPrefs): WatchResult {
  const local = teamsInMarket(prefs.market);
  const inHome = local.includes(game.home);
  const inAway = local.includes(game.away);
  const has = (s: ServiceId) => prefs.services.includes(s);

  const options: WatchOption[] = [];
  const elsewhere: string[] = [];
  let exclusive = POSTSEASON_EXCLUSIVE && game.seasonType === 3;

  const listed = game.broadcasts.filter((b) => !classify(b.name).pass);
  const applies = listed.filter(
    (b) => b.scope === 'national' || (b.scope === 'home' && inHome) || (b.scope === 'away' && inAway),
  );
  for (const b of applies) {
    const c = classify(b.name);
    if (b.scope === 'national' && c.exclusive) exclusive = true;
    const svc = c.services.find(has);
    if (svc) options.push({ label: b.name, service: svc, note: b.scope === 'national' ? 'National' : 'Local' });
    else elsewhere.push(b.name);
  }

  const passOk = has(PASS) && !exclusive && !inHome && !inAway;
  if (passOk) options.push({ label: PASS_LABEL, service: PASS, note: 'Out of market' });

  if (game.broadcasts.length === 0) {
    return {
      status: passOk ? 'maybe' : 'none',
      options,
      elsewhere,
      note: passOk
        ? `Broadcasts aren’t posted yet. ${PASS_LABEL}, unless it turns out to be national.`
        : 'Broadcasts aren’t posted yet.',
    };
  }

  if (options.length > 0) {
    const first = options[0]!;
    const note =
      first.service === PASS && first.note === 'Out of market'
        ? `Out of your market, so it’s on ${PASS_LABEL}.`
        : first.note === 'Local'
          ? `Local to you, so it’s blacked out on ${PASS_LABEL}.`
          : 'National broadcast.';
    return { status: 'watch', options, elsewhere, note };
  }

  let note = 'Not on any of your services.';
  if (exclusive) note = `National exclusive on ${applies.filter((b) => b.scope === 'national').map((b) => b.name).join(' / ')}.`;
  else if (inHome || inAway) note = `Local to you, so it’s blacked out on ${PASS_LABEL}.`;
  return { status: 'none', options, elsewhere, note };
}
