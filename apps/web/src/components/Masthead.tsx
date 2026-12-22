import { Masthead as SportsMasthead } from '@mozabes/ygg-sports/ui';
import * as theme from '../lib/theme';

/** One sticky bar (layout from ygg-sports): wordmark, sections, theme. */
export function Masthead() {
  return (
    <SportsMasthead
      league="NHL"
      theme={theme}
      links={[
        { href: '/', label: 'Tonight', end: true },
        { href: '/standings', label: 'Standings' },
        { href: '/playoffs', label: 'Playoffs' },
        { href: '/settings', label: 'Settings' },
      ]}
    />
  );
}
