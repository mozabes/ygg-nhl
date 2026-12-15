/**
 * ygg-nhl's server: everything that is the NHL's. The database, sync, scheduler, API and serving
 * come from @mozabes/ygg-sports/server; this says which ESPN feed, how a standings row reads and
 * how NHL highlight titles name games.
 */
import { createSportsServer, type ServerLeague } from '@mozabes/ygg-sports/server';
import { CHANNEL_ID, matchHighlight, seasonFor, team, teamByEspnId, TEAMS, type Game, type Standing } from '@ygg-nhl/shared';

const league: ServerLeague<Game, Standing> = {
  id: 'ygg-nhl',
  port: 4004,
  schedule: 'day',
  teamCount: TEAMS.length,
  seasonFor,
  nextSlate: true,
  espn: {
    sport: 'hockey/nhl',
    abbrFor: (id) => teamByEspnId(id)?.abbr,
    groupNames: { forwards: 'Forwards', defenses: 'Defense', skaters: 'Skaters', goalies: 'Goalies' },
    // By division, seeded the way ESPN seeds the conference (tiebreakers included).
    standingsQuery: 'level=3',
    standingsRow: (abbr, s) => {
      const t = team(abbr)!;
      return {
        team: abbr,
        conf: t.conf,
        division: t.division,
        seed: s.value('playoffSeed'),
        gp: s.value('gamesPlayed'),
        wins: s.value('wins'),
        losses: s.value('losses'),
        otl: s.value('otLosses') || s.value('overtimeLosses'),
        points: s.value('points'),
        rw: s.value('regWins'),
        gf: s.value('pointsFor'),
        ga: s.value('pointsAgainst'),
        streak: s.shown('streak'),
        lastTen: s.shown('Last Ten Games').replace(/,.*$/, ''),
        home: s.shown('Home'),
        road: s.shown('Road'),
      };
    },
  },
  highlights: {
    channelId: CHANNEL_ID,
    match(title) {
      const m = matchHighlight(title);
      return m && { teams: [m.away, m.home], day: m.day ?? undefined, kind: m.kind };
    },
  },
};

export const server = createSportsServer(league, import.meta.url);
