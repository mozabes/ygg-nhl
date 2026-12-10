/** The 32 teams. `abbr` is ours (NHL-style: LAK, NJD, SJS, TBL, UTA) and is what every table and URL
 *  uses; `espnId` is how the ESPN adapter maps its data onto it. `market` groups teams that share a
 *  TV market, which is what out-of-market blackouts follow (simplified: one market per team; New York
 *  has three teams, Los Angeles two). Canadian markets are listed, but Canadian TV isn't modelled. */
export type Conference = 'East' | 'West';
export type Division = 'Atlantic' | 'Metropolitan' | 'Central' | 'Pacific';

export interface Team {
  abbr: string;
  espnId: string;
  city: string;
  name: string;
  conf: Conference;
  division: Division;
  market: string;
}

export const DIVISIONS: readonly { conf: Conference; division: Division }[] = [
  { conf: 'East', division: 'Atlantic' },
  { conf: 'East', division: 'Metropolitan' },
  { conf: 'West', division: 'Central' },
  { conf: 'West', division: 'Pacific' },
];

export const TEAMS: readonly Team[] = [
  { abbr: 'ANA', espnId: '25', city: 'Anaheim', name: 'Ducks', conf: 'West', division: 'Pacific', market: 'Los Angeles' },
  { abbr: 'BOS', espnId: '1', city: 'Boston', name: 'Bruins', conf: 'East', division: 'Atlantic', market: 'Boston' },
  { abbr: 'BUF', espnId: '2', city: 'Buffalo', name: 'Sabres', conf: 'East', division: 'Atlantic', market: 'Buffalo' },
  { abbr: 'CGY', espnId: '3', city: 'Calgary', name: 'Flames', conf: 'West', division: 'Pacific', market: 'Calgary' },
  { abbr: 'CAR', espnId: '7', city: 'Carolina', name: 'Hurricanes', conf: 'East', division: 'Metropolitan', market: 'Raleigh' },
  { abbr: 'CHI', espnId: '4', city: 'Chicago', name: 'Blackhawks', conf: 'West', division: 'Central', market: 'Chicago' },
  { abbr: 'COL', espnId: '17', city: 'Colorado', name: 'Avalanche', conf: 'West', division: 'Central', market: 'Denver' },
  { abbr: 'CBJ', espnId: '29', city: 'Columbus', name: 'Blue Jackets', conf: 'East', division: 'Metropolitan', market: 'Columbus' },
  { abbr: 'DAL', espnId: '9', city: 'Dallas', name: 'Stars', conf: 'West', division: 'Central', market: 'Dallas' },
  { abbr: 'DET', espnId: '5', city: 'Detroit', name: 'Red Wings', conf: 'East', division: 'Atlantic', market: 'Detroit' },
  { abbr: 'EDM', espnId: '6', city: 'Edmonton', name: 'Oilers', conf: 'West', division: 'Pacific', market: 'Edmonton' },
  { abbr: 'FLA', espnId: '26', city: 'Florida', name: 'Panthers', conf: 'East', division: 'Atlantic', market: 'Miami' },
  { abbr: 'LAK', espnId: '8', city: 'Los Angeles', name: 'Kings', conf: 'West', division: 'Pacific', market: 'Los Angeles' },
  { abbr: 'MIN', espnId: '30', city: 'Minnesota', name: 'Wild', conf: 'West', division: 'Central', market: 'Minneapolis' },
  { abbr: 'MTL', espnId: '10', city: 'Montreal', name: 'Canadiens', conf: 'East', division: 'Atlantic', market: 'Montreal' },
  { abbr: 'NSH', espnId: '27', city: 'Nashville', name: 'Predators', conf: 'West', division: 'Central', market: 'Nashville' },
  { abbr: 'NJD', espnId: '11', city: 'New Jersey', name: 'Devils', conf: 'East', division: 'Metropolitan', market: 'New York' },
  { abbr: 'NYI', espnId: '12', city: 'New York', name: 'Islanders', conf: 'East', division: 'Metropolitan', market: 'New York' },
  { abbr: 'NYR', espnId: '13', city: 'New York', name: 'Rangers', conf: 'East', division: 'Metropolitan', market: 'New York' },
  { abbr: 'OTT', espnId: '14', city: 'Ottawa', name: 'Senators', conf: 'East', division: 'Atlantic', market: 'Ottawa' },
  { abbr: 'PHI', espnId: '15', city: 'Philadelphia', name: 'Flyers', conf: 'East', division: 'Metropolitan', market: 'Philadelphia' },
  { abbr: 'PIT', espnId: '16', city: 'Pittsburgh', name: 'Penguins', conf: 'East', division: 'Metropolitan', market: 'Pittsburgh' },
  { abbr: 'SJS', espnId: '18', city: 'San Jose', name: 'Sharks', conf: 'West', division: 'Pacific', market: 'San Francisco' },
  { abbr: 'SEA', espnId: '124292', city: 'Seattle', name: 'Kraken', conf: 'West', division: 'Pacific', market: 'Seattle' },
  { abbr: 'STL', espnId: '19', city: 'St. Louis', name: 'Blues', conf: 'West', division: 'Central', market: 'St. Louis' },
  { abbr: 'TBL', espnId: '20', city: 'Tampa Bay', name: 'Lightning', conf: 'East', division: 'Atlantic', market: 'Tampa' },
  { abbr: 'TOR', espnId: '21', city: 'Toronto', name: 'Maple Leafs', conf: 'East', division: 'Atlantic', market: 'Toronto' },
  { abbr: 'UTA', espnId: '129764', city: 'Utah', name: 'Mammoth', conf: 'West', division: 'Central', market: 'Salt Lake City' },
  { abbr: 'VAN', espnId: '22', city: 'Vancouver', name: 'Canucks', conf: 'West', division: 'Pacific', market: 'Vancouver' },
  { abbr: 'VGK', espnId: '37', city: 'Vegas', name: 'Golden Knights', conf: 'West', division: 'Pacific', market: 'Las Vegas' },
  { abbr: 'WSH', espnId: '23', city: 'Washington', name: 'Capitals', conf: 'East', division: 'Metropolitan', market: 'Washington' },
  { abbr: 'WPG', espnId: '28', city: 'Winnipeg', name: 'Jets', conf: 'West', division: 'Central', market: 'Winnipeg' },
];

const byAbbr = new Map(TEAMS.map((t) => [t.abbr, t]));
const byEspn = new Map(TEAMS.map((t) => [t.espnId, t]));

export const team = (abbr: string): Team | undefined => byAbbr.get(abbr);
export const teamByEspnId = (id: string): Team | undefined => byEspn.get(id);

/** Every market, sorted, for the settings picker. */
export const MARKETS: readonly string[] = [...new Set(TEAMS.map((t) => t.market))].sort();

export const teamsInMarket = (market: string | null): string[] =>
  market ? TEAMS.filter((t) => t.market === market).map((t) => t.abbr) : [];
