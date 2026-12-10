import { Button, EmptyState, Grid, Heading, Link, PageHeader, RowList, Section, Stack, Text } from '@mozabes/ygg-ui';
import { useParams } from 'react-router';
import { addDays, easternDay, isDay, type Game } from '@ygg-nhl/shared';
import { GameFeature, GameRow } from '../components/Games';
import { useDay } from '../lib/api';
import { dayTitle, formatLongDay, formatShortDay, formatWeekday, zoneName } from '../lib/format';
import { usePrefs } from '../lib/prefs';

/** Yesterday's results or tomorrow's slate, beside the main day. */
function Neighbor({ day, title, games, pending }: { day: string; title: string; games: Game[]; pending: boolean }) {
  return (
    <Stack as="section" gap="medium">
      <Stack direction="row" justify="between" align="baseline" gap="medium">
        <Heading level={2} size="2xLarge">{title}</Heading>
        <Link href={day === easternDay() ? '/' : `/day/${day}`} variant="muted">
          <Text as="span" size="xSmall" mono tone="inherit">{formatWeekday(day)} {formatShortDay(day)} →</Text>
        </Link>
      </Stack>
      <RowList>
        {games.map((g) => (
          <GameRow key={g.id} game={g} compact />
        ))}
      </RowList>
      {!pending && games.length === 0 && <Text tone="muted">No games.</Text>}
    </Stack>
  );
}

export function Day() {
  const params = useParams();
  const today = easternDay();
  const day = params.day && isDay(params.day) ? params.day : today;
  const prev = addDays(day, -1);
  const next = addDays(day, 1);
  const main = useDay(day);
  const before = useDay(prev);
  const after = useDay(next);
  const prefs = usePrefs();

  const games = main.data?.games ?? [];
  const mine = games.filter((g) => prefs.teams.includes(g.home) || prefs.teams.includes(g.away));
  const rest = games.filter((g) => !mine.includes(g));
  const isToday = day === today;
  const quiet = !main.isPending && games.length === 0;
  const allQuiet = quiet && before.data?.games.length === 0 && after.data?.games.length === 0;
  const summary = main.isPending
    ? 'Loading…'
    : `${quiet ? (isToday ? formatLongDay(day) : 'Off night') : `${games.length} game${games.length === 1 ? '' : 's'}`}${mine.length > 0 ? ` · ${mine.length} with your teams` : ''} · times in ${zoneName()}`;

  return (
    <Stack gap="4xLarge">
      <PageHeader
        title={<Text as="span" size="inherit" tone={quiet ? 'accent' : 'inherit'}>{quiet ? `No games ${isToday ? 'tonight' : formatLongDay(day)}` : dayTitle(day)}</Text>}
        size="6xLarge"
        subtitle={<Text as="span" size="small" mono tone="muted">{summary}</Text>}
        actions={
          <Stack as="nav" direction="row" gap="small" wrap aria-label="Days">
            {[prev, day, next].map((d) => (
              <Button key={d} href={d === today ? '/' : `/day/${d}`} variant={d === day ? 'primary' : 'default'} aria-current={d === day ? 'page' : undefined}>
                {formatWeekday(d)} {formatShortDay(d)}
              </Button>
            ))}
          </Stack>
        }
      />

      {main.error && <EmptyState title="Couldn’t load games" description={String(main.error.message)} />}
      {allQuiet && main.data?.nextDay && (
        <Text>
          Next games: <Link href={`/day/${main.data.nextDay}`}>{formatLongDay(main.data.nextDay)}</Link>
        </Text>
      )}

      {mine.length > 0 && (
        <Section title="Your teams" size="large">
          <Grid minColumnWidth="20rem" gap="3xLarge">
            {mine.map((g) => (
              <GameFeature key={g.id} game={g} mine={prefs.teams} />
            ))}
          </Grid>
        </Section>
      )}

      {rest.length > 0 && (
        <Section title={mine.length > 0 ? 'Around the league' : 'All games'} size="large" divider={mine.length > 0 ? 'heavy' : false}>
          <RowList>
            {rest.map((g) => (
              <GameRow key={g.id} game={g} />
            ))}
          </RowList>
        </Section>
      )}

      {/* Only tonight gets last night's results and tomorrow's slate; other days stand alone. */}
      {isToday && (
        <Section divider={!quiet} aria-label="Last night and tomorrow">
          <Grid minColumnWidth="30rem" gap="4xLarge">
            <Neighbor day={prev} title="Last night" games={before.data?.games ?? []} pending={before.isPending} />
            <Neighbor day={next} title="Tomorrow" games={after.data?.games ?? []} pending={after.isPending} />
          </Grid>
        </Section>
      )}

      {games.length > 0 && prefs.teams.length === 0 && (
        <Text tone="muted">
          Want your teams on top? Follow them in <Link href="/settings">Settings</Link>.
        </Text>
      )}
    </Stack>
  );
}
