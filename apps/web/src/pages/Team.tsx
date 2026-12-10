import { EmptyState, Grid, Link, PageHeader, Row, RowList, Section, SimpleTable, Stack, Text } from '@mozabes/ygg-ui';
import { useParams } from 'react-router';
import { seasonLabel, team as findTeam } from '@ygg-nhl/shared';
import { GameFeature } from '../components/Games';
import { useStandings, useTeamGames } from '../lib/api';
import { formatShortDay, shortName, tipTime } from '../lib/format';
import { usePrefs } from '../lib/prefs';
import { Logo } from '../components/Logo';
import { FollowButton } from '../components/TeamList';

export function Team() {
  const abbr = (useParams().abbr ?? '').toUpperCase();
  const t = findTeam(abbr);
  const { data, isPending } = useTeamGames(abbr);
  const standings = useStandings().data;
  const { teams } = usePrefs();
  if (!t) return <EmptyState title="No such team" />;

  const games = data?.games ?? [];
  const played = games.filter((g) => g.state === 'post' && g.homeScore !== null).reverse();
  const live = games.find((g) => g.state === 'in');
  const upcoming = games.filter((g) => g.state === 'pre');
  const next = live ?? upcoming[0];
  const s = standings?.rows.find((r) => r.team === abbr);
  const place = s ? standings!.rows.filter((r) => r.division === s.division).findIndex((r) => r.team === abbr) + 1 : 0;

  return (
    <Stack gap="4xLarge">
      <PageHeader
        eyebrow={<Logo abbr={t.abbr} size={112} />}
        title={`${t.city} ${t.name}`}
        size="5xLarge"
        subtitle={
          <Text as="span" size="small" mono tone="muted">
            {s ? `${s.wins}–${s.losses}–${s.otl} · ${s.points} pts · ${place}${['th', 'st', 'nd', 'rd'][place] ?? 'th'} in the ${t.division} · ${s.streak}` : `${t.division} Division`}
            {data && ` · ${seasonLabel(data.season)}`}
          </Text>
        }
        actions={<FollowButton abbr={t.abbr} name={t.name} />}
      />

      {next && (
        <Section title={live ? 'Live now' : 'Next up'} size="large">
          <Grid minColumnWidth="20rem">
            <GameFeature game={next} mine={teams} />
          </Grid>
        </Section>
      )}

      <Section title="Game log" size="large" divider="heavy">
        {isPending && <Text tone="muted">Loading…</Text>}
        {!isPending && played.length === 0 && <Text tone="muted">No finished games stored yet.</Text>}
        {played.length > 0 && (
          <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono>
            <thead>
              <tr>
                <th>Date</th>
                <th>Opponent</th>
                <th>Result</th>
                <th data-align="end">Score</th>
                <th data-align="end">Record</th>
              </tr>
            </thead>
            <tbody>
              {played.map((g) => {
                const home = g.home === abbr;
                const us = (home ? g.homeScore : g.awayScore) ?? 0;
                const them = (home ? g.awayScore : g.homeScore) ?? 0;
                const won = us > them;
                // A loss after regulation is worth a point: OTL (overtime) or SOL (shootout).
                const result = won ? 'W' : /SO/.test(g.detail) ? 'SOL' : /OT/.test(g.detail) ? 'OTL' : 'L';
                return (
                  // The whole row opens the box score; the date is the real link for keyboard users.
                  <tr key={g.id}>
                    <td>
                      <Link href={`/games/${g.id}`} data-row-link variant="muted">{formatShortDay(g.day)}</Link>
                    </td>
                    <td>
                      <Stack direction="row" align="center" gap="small">
                        <Text as="span" size="inherit" tone="muted" className="vs">{home ? 'vs' : 'at'}</Text>
                        <Logo abbr={home ? g.away : g.home} size={28} />
                        <Text as="span" size="inherit" weight="semibold">{shortName(home ? g.away : g.home)}</Text>
                      </Stack>
                    </td>
                    <td><Text as="span" size="inherit" weight="semibold" tone={won ? 'default' : 'accent'}>{result}</Text></td>
                    <td data-align="end">{us}–{them}</td>
                    <td data-align="end"><Text as="span" size="inherit" tone="muted">{(home ? g.homeRecord : g.awayRecord) ?? ''}</Text></td>
                  </tr>
                );
              })}
            </tbody>
          </SimpleTable>
        )}
      </Section>

      {upcoming.length > 1 && (
        <Section title="Coming up" size="large" divider>
          <RowList>
            {upcoming.slice(next === upcoming[0] ? 1 : 0, 11).map((g) => (
              <Row
                key={g.id}
                href={`/games/${g.id}`}
                start={<Text as="span" size="small" mono tone="muted">{formatShortDay(g.day)}</Text>}
                startWidth="4.75rem"
                gap="large"
                end={<Text as="span" size="small" mono tone="muted">{tipTime(g.start)}</Text>}
              >
                <Stack direction="row" align="center" gap="small">
                  <Logo abbr={g.home === abbr ? g.away : g.home} size={32} />
                  <Text as="span" size="large" weight="semibold" lines={1}>{g.home === abbr ? `vs ${shortName(g.away)}` : `at ${shortName(g.home)}`}</Text>
                </Stack>
              </Row>
            ))}
          </RowList>
        </Section>
      )}
    </Stack>
  );
}
