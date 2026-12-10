import { Link, Navbar, Stack, Text, ThemeToggle, useIsLinkActive } from '@mozabes/ygg-ui';
import type { ReactNode } from 'react';
import { easternDay, seasonFor, seasonLabel } from '@ygg-nhl/shared';
import { applyTheme, isDark } from '../lib/theme';
import { formatLongDay } from '../lib/format';

function NavItem({ href, end, children }: { href: string; end?: boolean; children: ReactNode }) {
  const active = useIsLinkActive()(href, end);
  return (
    <Link href={href} aria-current={active ? 'page' : undefined}>
      <Text as="span" size="small" weight="semibold" tone="inherit">{children}</Text>
    </Link>
  );
}

/* The paper's masthead: title row, a heavy rule, then the section links on their own row. */
export function Masthead() {
  const today = easternDay();
  return (
    <Navbar
      stacked
      plainLinks
      navLabel="Main"
      brand={
        <Link href="/" className="plain">
          <Text as="span" size="5xLarge" display>
            YGG <Text as="span" size="inherit" tone="accent">NHL</Text>
          </Text>
        </Link>
      }
      actions={
        <Stack direction="row" align="center" gap="large">
          <Text as="span" size="small" mono>
            {formatLongDay(today)} · {seasonLabel(seasonFor(today))}
          </Text>
          <ThemeToggle target="html" defaultTheme={isDark() ? 'dark' : 'light'} onChange={(t) => applyTheme(t === 'light' ? 'light' : 'dark')} />
        </Stack>
      }
    >
      <NavItem href="/" end>Tonight</NavItem>
      <NavItem href="/standings">Standings</NavItem>
      <NavItem href="/settings">Settings</NavItem>
    </Navbar>
  );
}
