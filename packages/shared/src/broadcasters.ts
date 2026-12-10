/**
 * HAND-MAINTAINED. Maps broadcaster names, as the schedule source spells them, to the services
 * that carry them. This file is the heart of "where do I watch": when a new name shows up as
 * "unknown" on a game page, add a rule here, with a test. Rules are tried in order; the first match wins.
 *
 * US rights, 2026–27: ESPN/ABC (and ESPN+) and TNT/truTV (streaming on HBO Max) have the national
 * games; ESPN+ also carries every out-of-market game (NHL Power Play). Regional networks keep moving
 * to team apps, Victory+, Prime Video (local) and over-the-air stations (Scripps Sports). Canadian TV
 * (Sportsnet, TSN, CBC) isn't modelled: ESPN's listings rarely include it. Check the list each fall.
 */

export type ServiceId =
  | 'espn-plus'
  | 'espn'
  | 'hbo-max'
  | 'nhl-network'
  | 'prime'
  | 'team-app'
  | 'tv'
  | 'antenna';

export interface Service {
  id: ServiceId;
  label: string;
  help: string;
}

export const SERVICES: readonly Service[] = [
  { id: 'espn-plus', label: 'ESPN+', help: 'Every out-of-market game, plus some national exclusives. Local and national TV games are blacked out.' },
  { id: 'espn', label: 'ESPN app', help: 'ESPN and ABC games, with an ESPN subscription.' },
  { id: 'hbo-max', label: 'HBO Max', help: 'TNT and truTV games stream here.' },
  { id: 'nhl-network', label: 'NHL Network', help: 'The league’s channel.' },
  { id: 'prime', label: 'Prime Video', help: 'Some teams’ local games. In-market only.' },
  { id: 'team-app', label: 'Team apps', help: 'A team’s own streaming app or Victory+. In-market only.' },
  { id: 'tv', label: 'Cable or live TV', help: 'A TV provider: national cable channels and regional sports networks.' },
  { id: 'antenna', label: 'Antenna', help: 'Free over-the-air local stations (Scripps Sports and others).' },
];

/** The out-of-market package: ESPN lists it as a national broadcast on nearly every game. */
export const PASS: ServiceId = 'espn-plus';
export const PASS_LABEL = 'ESPN+';

export const serviceLabel = (id: ServiceId): string => SERVICES.find((s) => s.id === id)?.label ?? id;

export interface BroadcasterRule {
  match: RegExp;
  /** Any one of these services gets you the broadcast. */
  services: ServiceId[];
  /** A national broadcast that blacks the game out on the out-of-market package. */
  exclusive?: boolean;
  /** The out-of-market package itself; the resolver decides when it applies. */
  pass?: boolean;
}

export const BROADCASTER_RULES: readonly BroadcasterRule[] = [
  { match: /^ESPN\+$/i, services: ['espn-plus'], pass: true },
  { match: /^ABC$/i, services: ['tv', 'antenna', 'espn'], exclusive: true },
  { match: /^ESPN\s?2?$|^ESPN Deportes$|^ESPN Unl/i, services: ['tv', 'espn'], exclusive: true },
  { match: /^Hulu$/i, services: ['espn-plus'], exclusive: true },
  { match: /^TNT$|^truTV$|^TBS$|^(HBO )?Max$/i, services: ['tv', 'hbo-max'], exclusive: true },
  { match: /^NHL Net/i, services: ['tv', 'nhl-network'] },
  { match: /^Prime Video \(Local\)$/i, services: ['prime'] },
  { match: /Prime Video|Amazon/i, services: ['prime'], exclusive: true },
  // A team's own app or site, or Victory+: "Mammoth+", "BN+", "Blues App", "Kings.TV".
  { match: /\bApp\b|\+\s*$|Victory|\.TV$|\.com$/i, services: ['team-app'] },
  // Over-the-air stations: Scripps Sports, call signs (KONG, KCOP, WPIX), branded locals ("Utah 16", "Fox 11 Plus").
  { match: /Scripps|^[KW][A-Z]{2,3}\b|^Utah 16$|^Fox \d+|^Gray Media|^Bally Live/i, services: ['antenna', 'tv'] },
  // Regional sports networks; ESPN's codes like "CARNHL" stand in for a FanDuel Sports Network feed.
  {
    match: /FanDuel|^FDSN|^[A-Z]{3}NHL$|^NESN|^MSG|^SNY|^YES|NBC Sports|^MNMT|Monumental|Altitude|^CHSN|Chicago Sports|SportsNet|Space City|Marquee|^KHN|Kraken Hockey|^DSN$|Delmarva|The Spot|^ABTV$|Root Sports/i,
    services: ['tv'],
  },
  // Canadian TV, listed now and then. Shown, but not resolved to a service.
  { match: /^Sportsnet|^SN\d?$|^TSN\d?$|^CBC$|^TVAS?\d?$|^RDS\d?$|^Citytv$/i, services: ['tv'] },
];

export interface Classified {
  services: ServiceId[];
  exclusive: boolean;
  pass: boolean;
  known: boolean;
}

/** Unknown names fall back to "a TV provider", flagged so the UI can show the raw name. */
export function classify(name: string): Classified {
  const rule = BROADCASTER_RULES.find((r) => r.match.test(name.trim()));
  return rule
    ? { services: rule.services, exclusive: rule.exclusive ?? false, pass: rule.pass ?? false, known: true }
    : { services: ['tv'], exclusive: false, pass: false, known: false };
}

/** Every postseason game is a national exclusive? NHL playoff rounds stay on regional TV and ESPN+ early on. */
export const POSTSEASON_EXCLUSIVE = false;
