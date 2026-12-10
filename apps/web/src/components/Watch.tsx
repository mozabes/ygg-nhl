import { Eyebrow, Text } from '@mozabes/ygg-ui';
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
    <div className="watch">
      <Eyebrow marker={false} className="kicker muted">{label}</Eyebrow>
      <Text as="div" size="inherit" className={`watch-main ${lit ? 'accent' : 'muted'}`}>{main}</Text>
      {note && <Text as="div" size="inherit" className="watch-note">{note}</Text>}
    </div>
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
  if (!raw) return <Text as="span" size="inherit" className="muted">Not posted yet</Text>;
  const answer = w.configured && w.options.length > 0 ? w.options.map((o) => o.label).join(' · ') : null;
  return (
    <span className="watch-inline">
      {answer ? <Text as="span" size="inherit" className="accent">{answer}</Text> : l.national ? <Text as="span" size="inherit" className="accent">{l.national}</Text> : null}
      <Text as="span" size="inherit" className="muted">{answer ? raw : l.local}</Text>
    </span>
  );
}
