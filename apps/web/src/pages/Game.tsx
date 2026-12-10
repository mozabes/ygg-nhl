import { AspectRatio, Button, EmptyState, Eyebrow, Grid, Heading, Link, Section, SimpleTable, Stack, Text } from '@mozabes/ygg-ui';
import { useParams } from 'react-router';
import { BOX_STATS, easternDay, classify, periodName, serviceLabel, type Broadcast, type PlayerGroup, type TeamBox } from '@ygg-nhl/shared';
import { columnsFor, SPLIT_STARTERS } from '../lib/box';
import { Logo } from '../components/Logo';
import { WatchBlock } from '../components/Watch';
import { useGame } from '../lib/api';
import { formatLongDay, statusText, teamName, tipTime, winner } from '../lib/format';

function PlayerTable({ group }: { group: PlayerGroup }) {
  const cols = columnsFor(group.name);
  const idx = cols.map(([label]) => group.labels.indexOf(label));
  const played = group.players.filter((p) => !p.dnp);
  const starters = SPLIT_STARTERS ? played.filter((p) => p.starter) : [];
  const rest = SPLIT_STARTERS ? played.filter((p) => !p.starter) : played;
  const out = group.players.filter((p) => p.dnp);
  const cells = (stats: string[]) => idx.map((i, k) => <td key={cols[k]![1]} data-align="end">{i >= 0 ? (stats[i] ?? '') : ''}</td>);
  const name = (p: { short: string; pos: string }) => (
    <td>
      <Stack direction="row" align="baseline" gap="xSmall">
        <Text as="span" size="inherit" weight="semibold">{p.short}</Text>
        <Text as="span" size="xSmall" tone="faint">{p.pos}</Text>
      </Stack>
    </td>
  );
  const shown = [...starters, ...rest];
  return (
    <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono stickyColumn>
      <thead>
        <tr>
          <th>{group.name}</th>
          {cols.map(([, h]) => <th key={h} data-align="end">{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {shown.map((p, i) => (
          // A dashed rule between starters and the bench.
          <tr key={`${p.id}-${i}`} data-break={starters.length > 0 && i === starters.length - 1 ? 'dashed' : undefined}>
            {name(p)}
            {cells(p.stats)}
          </tr>
        ))}
        {out.map((p) => (
          <tr key={p.id} data-muted>
            {name(p)}
            <td colSpan={cols.length}>Did not play{p.reason ? ` · ${p.reason.toLowerCase()}` : ''}</td>
          </tr>
        ))}
      </tbody>
      {group.totals.length > 0 && (
        <tfoot>
          <tr>
            <td>Totals</td>
            {cells(group.totals)}
          </tr>
        </tfoot>
      )}
    </SimpleTable>
  );
}

function TeamPlayers({ box }: { box: TeamBox }) {
  return (
    <Stack gap="large">
      {/* Logo and name together are one link to the team. */}
      <Heading level={3} size="2xLarge">
        <Link href={`/teams/${box.team}`} className="plain">
          <Stack direction="row" align="center" gap="small" as="span">
            <Logo abbr={box.team} size={40} />
            {teamName(box.team)}
          </Stack>
        </Link>
      </Heading>
      {box.groups.map((g) => (
        <PlayerTable key={g.name} group={g} />
      ))}
    </Stack>
  );
}

const SCOPES: { scope: Broadcast['scope']; label: string }[] = [
  { scope: 'national', label: 'National' },
  { scope: 'away', label: 'Away market' },
  { scope: 'home', label: 'Home market' },
];

/** Higher wins unless the stat says otherwise. Compares the leading number of "11-37" style values. */
function leader(lowerIsBetter: boolean, a?: string, b?: string): 'a' | 'b' | null {
  const x = parseFloat(a ?? '');
  const y = parseFloat(b ?? '');
  if (Number.isNaN(x) || Number.isNaN(y) || x === y) return null;
  return (x > y) !== lowerIsBetter ? 'a' : 'b';
}

export function Game() {
  const id = useParams().id ?? '';
  const { data: g, isPending, error } = useGame(id);
  if (isPending) return <Text tone="muted">Loading…</Text>;
  if (error || !g) return <EmptyState title="Game not found" />;

  const win = winner(g);
  const periods = Math.max(3, g.homeLines.length, g.awayLines.length);
  const shootout = /SO/.test(g.detail);
  const away = g.box.find((b) => b.team === g.away);
  const home = g.box.find((b) => b.team === g.home);

  const side = (abbr: string, score: number | null, rec: string | null) => (
    <Stack align="center" gap="small" className="scoreboard-team">
      <Link href={`/teams/${abbr}`} className="plain">
        <Stack align="center" gap="small" as="span">
          <Logo abbr={abbr} size={96} />
          <Eyebrow marker={false}>{teamName(abbr)}</Eyebrow>
        </Stack>
      </Link>
      <Text as="span" size="6xLarge" display tone={win && win !== abbr ? 'faint' : 'default'}>{score ?? abbr}</Text>
      <Text as="span" size="xSmall" mono tone="muted">{rec ?? ''}</Text>
    </Stack>
  );

  return (
    <Stack gap="4xLarge">
      <Stack gap="2xLarge">
        <Text size="small" mono tone="muted">
          <Link href={g.day === easternDay() ? '/' : `/day/${g.day}`} variant="muted">{formatLongDay(g.day)}</Link> · {tipTime(g.start)}
          {g.venue && ` · ${g.venue}`}
        </Text>
        <div className="scoreboard">
          {side(g.away, g.awayScore, g.awayRecord)}
          <Stack align="center" gap="small">
            <Text as="span" size="2xLarge" display tone={g.state === 'in' ? 'accent' : 'default'}>{statusText(g)}</Text>
            <Text as="span" size="xSmall" mono tone="muted">{g.away} at {g.home}</Text>
          </Stack>
          {side(g.home, g.homeScore, g.homeRecord)}
        </div>
      </Stack>

      {g.state !== 'post' && (
        <Section divider="heavy" aria-label="Where to watch">
          <WatchBlock game={g} />
        </Section>
      )}

      {g.highlights.length > 0 && (
        <Section title="Highlights" divider="heavy">
          <Stack gap="large">
            <AspectRatio className="video">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${g.highlights[0]!.videoId}`}
                title={g.highlights[0]!.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </AspectRatio>
            <Stack direction="row" gap="small" wrap>
              {g.highlights.map((h) => (
                <Button key={h.videoId} href={`https://www.youtube.com/watch?v=${h.videoId}`} target="_blank" rel="noreferrer">
                  {h.kind === 'extended' ? 'Extended highlights' : 'Full game highlights'} on YouTube
                </Button>
              ))}
            </Stack>
          </Stack>
        </Section>
      )}

      {g.state !== 'pre' && (
        <Section title="Line score" divider="heavy">
          <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono>
            <thead>
              <tr>
                <th>Team</th>
                {Array.from({ length: periods }, (_, i) => <th key={i} data-align="end">{periodName(i, periods, shootout)}</th>)}
                <th data-align="end">T</th>
              </tr>
            </thead>
            <tbody>
              {([['away', g.away, g.awayLines, g.awayScore], ['home', g.home, g.homeLines, g.homeScore]] as const).map(([k, abbr, lines, total]) => (
                <tr key={k}>
                  <td><Link href={`/teams/${abbr}`} className="plain"><Text as="span" size="inherit" weight="semibold" tone="inherit">{abbr}</Text></Link></td>
                  {Array.from({ length: periods }, (_, i) => <td key={i} data-align="end">{lines[i] ?? '–'}</td>)}
                  <td data-align="end"><Text as="span" size="inherit" weight="semibold" tone="strong">{total ?? ''}</Text></td>
                </tr>
              ))}
            </tbody>
          </SimpleTable>
        </Section>
      )}

      {away && home && (away.groups.length > 0 || home.groups.length > 0) && (
        <Section title={`Box score${g.state === 'in' ? ' · live' : ''}`} divider="heavy">
          <Stack gap="3xLarge">
            <TeamPlayers box={away} />
            <TeamPlayers box={home} />
          </Stack>
        </Section>
      )}

      {away && home && (
        <Section title="Team stats" divider="heavy">
          <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono className="compare">
            <thead>
              <tr>
                <th>
                  <Link href={`/teams/${g.away}`} className="plain">
                    <Stack direction="row" align="center" gap="small" as="span">
                      {g.away}
                      <Logo abbr={g.away} size={28} />
                    </Stack>
                  </Link>
                </th>
                <th />
                <th>
                  <Link href={`/teams/${g.home}`} className="plain">
                    <Stack direction="row" align="center" justify="end" gap="small" as="span">
                      <Logo abbr={g.home} size={28} />
                      {g.home}
                    </Stack>
                  </Link>
                </th>
              </tr>
            </thead>
            <tbody>
              {BOX_STATS.filter((s) => away.stats[s.key] !== undefined).map((s) => {
                const lead = leader(s.lowerIsBetter ?? false, away.stats[s.key], home.stats[s.key]);
                return (
                  <tr key={s.key}>
                    <td className={lead === 'a' ? 'lead' : ''}>{away.stats[s.key]}</td>
                    <td>{s.label}</td>
                    <td className={lead === 'b' ? 'lead' : ''}>{home.stats[s.key]}</td>
                  </tr>
                );
              })}
            </tbody>
          </SimpleTable>
        </Section>
      )}

      <Section title="Broadcasts" divider>
        {g.broadcasts.length === 0 ? (
          <Text tone="muted">None listed{g.state === 'pre' ? ' yet' : ''}.</Text>
        ) : (
          <Grid minColumnWidth="14rem" gap="2xLarge">
            {SCOPES.map(({ scope, label }) => {
              const list = g.broadcasts.filter((b) => b.scope === scope);
              if (list.length === 0) return null;
              return (
                <Stack key={scope} gap="small">
                  <Eyebrow marker={false}>{label}</Eyebrow>
                  <Stack as="ul" gap="xSmall" className="plain-list">
                    {list.map((b) => {
                      const c = classify(b.name);
                      return (
                        <Stack as="li" key={b.name} direction="row" justify="between" align="baseline" gap="medium">
                          <Text as="span">{b.name}</Text>
                          <Text as="span" size="xSmall" mono tone="muted">{c.known ? serviceLabel(c.services[0]!) : 'unknown'}</Text>
                        </Stack>
                      );
                    })}
                  </Stack>
                </Stack>
              );
            })}
          </Grid>
        )}
      </Section>
    </Stack>
  );
}
