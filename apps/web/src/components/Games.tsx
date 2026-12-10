import { Card, Row, Stack, Tag, Text } from '@mozabes/ygg-ui';
import { gameTag, type Game } from '@ygg-nhl/shared';
import { shortName, statusText, winner } from '../lib/format';
import { Logo } from './Logo';
import { WatchBlock, WatchInline } from './Watch';

/** The accent dot after a team you follow. */
export const MineDot = () => <span className="mine-dot" role="img" aria-label="following" />;

export function GameFeature({ game: g, mine }: { game: Game; mine: string[] }) {
  const win = winner(g);
  const line = (side: 'home' | 'away') => {
    const abbr = side === 'home' ? g.home : g.away;
    const rec = side === 'home' ? g.homeRecord : g.awayRecord;
    const score = side === 'home' ? g.homeScore : g.awayScore;
    const tone = win !== null && win !== abbr ? 'faint' : 'default';
    return (
      <Row padded={false} gap="medium" start={<Logo abbr={abbr} size={56} />} end={<Text as="span" size={score === null ? 'small' : '4xLarge'} display={score !== null} mono={score === null} tone={score === null ? 'muted' : tone}>{score ?? rec ?? ''}</Text>}>
        <Text as="span" size="4xLarge" display tone={tone} className="with-dot">
          {side === 'home' && <Text as="span" size="inherit" tone="faint">@ </Text>}
          {abbr}
          {mine.includes(abbr) && <MineDot />}
        </Text>
      </Row>
    );
  };
  return (
    <Card href={`/games/${g.id}`} variant="ghost" padded={false} gap="large" className="feature">
      <Stack direction="row" justify="between" align="center" gap="medium">
        <Stack direction="row" align="center" gap="small">
          <Text as="span" size="small" mono tone={g.state === 'in' ? 'accent' : 'default'}>{statusText(g)}</Text>
          <GameTag game={g} />
        </Stack>
        <Text as="span" size="small" mono tone="muted">{shortName(mine.includes(g.away) ? g.away : g.home)}</Text>
      </Stack>
      <Stack gap="small">
        {line('away')}
        {line('home')}
      </Stack>
      <WatchBlock game={g} />
    </Card>
  );
}

/** ESPN's note on special games (playoff rounds, outdoor games); nothing for ordinary ones. */
export function GameTag({ game }: { game: Game }) {
  const label = gameTag(game);
  return label ? <Tag variant="primary">{label}</Tag> : null;
}

function Matchup({ game: g, size }: { game: Game; size: 'medium' | 'large' }) {
  const win = winner(g);
  const team = (abbr: string, score: number | null) => (
    <Stack direction="row" align="center" gap="small" as="span">
      <Logo abbr={abbr} size={32} />
      <Text as="span" size={size} weight="semibold" tone={win && win !== abbr ? 'faint' : 'default'}>
        {abbr}
        {score !== null && <Text as="span" size="inherit" mono> {score}</Text>}
      </Text>
    </Stack>
  );
  return (
    <Stack direction="row" align="center" gap="small" wrap>
      {team(g.away, g.awayScore)}
      <Text as="span" size={size} tone="muted">at</Text>
      {team(g.home, g.homeScore)}
      <GameTag game={g} />
    </Stack>
  );
}

/** One game in a list: time | matchup | where to watch | highlights or box. Compact rows put the watch line under the matchup. */
export function GameRow({ game: g, label, compact = false }: { game: Game; label?: string; compact?: boolean }) {
  const time = <Text as="span" size="small" mono tone={g.state === 'in' ? 'accent' : 'muted'}>{label ?? statusText(g)}</Text>;
  if (compact) {
    return (
      <Row href={`/games/${g.id}`} start={time} startWidth="4.75rem" align="start">
        <Matchup game={g} size="medium" />
        <WatchInline game={g} />
      </Row>
    );
  }
  return (
    <Row
      href={`/games/${g.id}`}
      start={time}
      startWidth="4.75rem"
      gap="large"
      detail={<WatchInline game={g} />}
      detailWidth={0.7}
      end={g.state === 'post' ? <Text as="span" size="xSmall" mono tone={g.highlight ? 'accent' : 'muted'}>{g.highlight ? '▶ Highlights' : 'Box'}</Text> : undefined}
    >
      <Matchup game={g} size="large" />
    </Row>
  );
}
