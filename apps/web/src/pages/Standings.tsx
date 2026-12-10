import { useState } from 'react';
import { EmptyState, Grid, Heading, Link, PageHeader, SimpleTable, Stack, Text, Toggle } from '@mozabes/ygg-ui';
import { DIVISIONS, team, type Conference, type Standing } from '@ygg-nhl/shared';
import { MineDot } from '../components/Games';
import { Logo } from '../components/Logo';
import { useStandings } from '../lib/api';
import { formatLongDay } from '../lib/format';
import { usePrefs } from '../lib/prefs';

/** Points percentage: points over points available. */
const pct = (s: Standing) => (s.gp === 0 ? '.000' : (s.points / (s.gp * 2)).toFixed(3).replace(/^0/, ''));
const diff = (s: Standing) => (s.gf - s.ga > 0 ? `+${s.gf - s.ga}` : String(s.gf - s.ga));

/** One table: a division, or a wild-card group. `cut` puts a heavy rule after that many rows. */
function Table({ title, rows, mine, cut, label }: { title: string; rows: Standing[]; mine: string[]; cut?: number; label: string }) {
  return (
    <Stack as="section" aria-label={label} gap="small">
      <Heading level={3} size="xLarge" tone="muted">{title}</Heading>
      <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono stickyColumn>
        <thead>
          <tr>
            <th aria-label="Team" />
            {['GP', 'W', 'L', 'OT', 'PTS', 'P%', 'RW', 'GF', 'GA', 'Diff', 'Home', 'Road', 'L10', 'Strk'].map((h) => (
              <th key={h} data-align="end">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((s, i) => {
            const t = team(s.team);
            return (
              // The whole row opens the team; the name is the real link for keyboards and screen readers.
              <tr key={s.team} data-highlight={mine.includes(s.team) || undefined} data-break={cut !== undefined && i === cut - 1 ? 'strong' : undefined}>
                <td>
                  <Stack direction="row" align="center" gap="small">
                    <Text as="span" size="xSmall" tone="faint" className="seed">{i + 1}</Text>
                    <Logo abbr={s.team} size={28} />
                    <Link href={`/teams/${s.team}`} data-row-link className="plain">
                      <Text as="span" size="small" weight="semibold" tone="inherit">{t ? t.name : s.team}</Text>
                    </Link>
                    {mine.includes(s.team) && <MineDot />}
                  </Stack>
                </td>
                {[s.gp, s.wins, s.losses, s.otl].map((v, k) => <td key={k} data-align="end">{v}</td>)}
                <td data-align="end"><Text as="span" size="inherit" weight="semibold" tone="strong">{s.points}</Text></td>
                {[pct(s), s.rw, s.gf, s.ga, diff(s), s.home, s.road, s.lastTen, s.streak].map((v, k) => <td key={k} data-align="end">{v}</td>)}
              </tr>
            );
          })}
        </tbody>
      </SimpleTable>
    </Stack>
  );
}

type View = 'division' | 'wildcard';

/** The wild-card picture: each division's top three, then everyone else in the conference by seed. */
function WildCard({ conf, rows, mine }: { conf: Conference; rows: Standing[]; mine: string[] }) {
  const divs = DIVISIONS.filter((d) => d.conf === conf);
  const top = divs.map((d) => ({ d, rows: rows.filter((r) => r.division === d.division).slice(0, 3) }));
  const inTop = new Set(top.flatMap((x) => x.rows.map((r) => r.team)));
  const rest = rows.filter((r) => r.conf === conf && !inTop.has(r.team));
  return (
    <Stack gap="2xLarge">
      <Heading level={2} size="3xLarge">{conf}</Heading>
      {top.map(({ d, rows: r }) => (
        <Table key={d.division} title={d.division} rows={r} mine={mine} label={`${d.division} top three`} />
      ))}
      <Table title="Wild card" rows={rest} mine={mine} cut={2} label={`${conf} wild card`} />
    </Stack>
  );
}

export function Standings() {
  const { data, isPending, error } = useStandings();
  const { teams } = usePrefs();
  const [view, setView] = useState<View>('division');
  const rows = data?.rows ?? [];
  return (
    <Stack gap="4xLarge">
      <PageHeader
        title="The Standings"
        size="6xLarge"
        subtitle={data?.day ? <Text as="span" size="small" mono tone="muted">As of {formatLongDay(data.day)}</Text> : undefined}
        actions={
          <Stack direction="row" gap="small" role="group" aria-label="Standings view">
            {(['division', 'wildcard'] as const).map((v) => (
              <Toggle key={v} pressed={view === v} onPressedChange={() => setView(v)}>
                {v === 'division' ? 'Division' : 'Wild card'}
              </Toggle>
            ))}
          </Stack>
        }
      />
      {isPending && <Text tone="muted">Loading…</Text>}
      {error && <EmptyState title="Couldn’t load standings" />}
      {data && rows.length === 0 && <EmptyState title="No standings yet" description="The server saves them after its first sync." />}
      {rows.length > 0 && (
        <>
          <Grid minColumnWidth="34rem" gap="4xLarge">
            {(['East', 'West'] as const).map((conf) =>
              view === 'wildcard' ? (
                <WildCard key={conf} conf={conf} rows={rows} mine={teams} />
              ) : (
                <Stack key={conf} gap="2xLarge">
                  <Heading level={2} size="3xLarge">{conf}</Heading>
                  {DIVISIONS.filter((d) => d.conf === conf).map((d) => (
                    <Table key={d.division} title={d.division} rows={rows.filter((r) => r.division === d.division)} mine={teams} cut={3} label={`${d.division} Division`} />
                  ))}
                </Stack>
              ),
            )}
          </Grid>
          <Text size="small" tone="muted" className="narrow-copy">
            {view === 'division'
              ? 'Heavy rule: the top three in each division make the playoffs.'
              : 'Each division’s top three make the playoffs, and so do the two best of the rest in each conference (heavy rule).'}{' '}
            Two points a win, one for an overtime or shootout loss (OT). RW: regulation wins, the first tiebreaker.{' '}
            <MineDot /> teams you follow.
          </Text>
        </>
      )}
    </Stack>
  );
}
