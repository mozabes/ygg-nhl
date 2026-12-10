import { Divider, Eyebrow, Stack, Text } from '@mozabes/ygg-ui';
import { resolveWatch, type Game } from '@ygg-nhl/shared';
import { listing } from '@mozabes/ygg-sports/web';
import { usePrefs } from '../lib/prefs';

/** The resolved answer for one game, as a hook so cards and rows agree. */
export function useWatch(game: Game) {
  const prefs = usePrefs();
  return { ...resolveWatch(game, prefs), configured: prefs.services.length > 0 };
}

function Block({ label, main, lit, note }: { label: string; main: string; lit: boolean; note?: string }) {
  return (
    <Stack gap="xSmall">
      <Divider spacing="none" />
      <Eyebrow marker={false}>{label}</Eyebrow>
      <Answer lit={lit}>{main}</Answer>
      {note && <Text size="small" tone="muted">{note}</Text>}
    </Stack>
  );
}

/** The answer itself, in the headline face. */
function Answer({ lit, children }: { lit: boolean; children: string }) {
  return (
    <Text as="div" size="2xLarge" display tone={lit ? 'accent' : 'muted'}>
      {children}
    </Text>
  );
}

/** "Watch on" block for feature cards and the game page. Nothing once a game is over. */
export function WatchBlock({ game }: { game: Game }) {
  const w = useWatch(game);
  if (game.state === 'post') return null;
  const l = listing(game);
  if (!w.configured || game.broadcasts.length === 0) {
    return (
      <Block
        label={l.national ? 'National TV' : 'On TV'}
        main={l.national || (l.local ? 'Local broadcasts' : 'Not posted yet')}
        lit={game.broadcasts.length > 0}
        note={l.local || (game.broadcasts.length === 0 ? 'Broadcasters are usually posted the day before or the day of the game.' : undefined)}
      />
    );
  }
  const note = [w.note, w.elsewhere.length > 0 ? `Also on ${w.elsewhere.join(', ')}.` : ''].filter(Boolean).join(' ');
  return (
    <Block
      label={w.status === 'maybe' ? 'Probably on' : 'Watch on'}
      main={w.options.map((o) => o.label).join(' · ') || 'Not on your services'}
      lit={w.status !== 'none'}
      note={note || undefined}
    />
  );
}

/** Two-line version for list rows: your answer (if you've set services), then what's listed. */
export function WatchInline({ game }: { game: Game }) {
  const w = useWatch(game);
  if (game.state === 'post') return null;
  const l = listing(game);
  const raw = [l.national, l.local].filter(Boolean).join(' / ');
  if (!raw) return <Text as="span" size="small" tone="muted">Not posted yet</Text>;
  const answer = w.configured && w.options.length > 0 ? w.options.map((o) => o.label).join(' · ') : null;
  const top = answer ?? l.national;
  const below = answer ? raw : l.local;
  return (
    <Stack gap="3xSmall">
      {top && <Text as="span" size="small" tone="accent">{top}</Text>}
      {below && <Text as="span" size="xSmall" tone="muted">{below}</Text>}
    </Stack>
  );
}
