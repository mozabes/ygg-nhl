import { Checkbox, Container, Grid, PageHeader, Section, Select, Stack, Text, Toggle } from '@mozabes/ygg-ui';
import { TeamList } from '../components/TeamList';
import { MARKETS, SERVICES } from '@ygg-nhl/shared';
import { setPrefs, toggleService, usePrefs } from '../lib/prefs';
import { applyTheme, THEME_CHOICES, useTheme } from '../lib/theme';

export function Settings() {
  const prefs = usePrefs();
  const theme = useTheme();

  return (
    <Stack gap="4xLarge">
      <PageHeader title="Settings" size="6xLarge" subtitle={<Text as="span" tone="muted">Saved in this browser only. No account needed.</Text>} />

      <Section title="Teams you follow" divider="heavy">
        <TeamList />
      </Section>

      <Section title="Where you watch from" divider="heavy">
        <Container size="xSmall" centered={false} gutter={false}>
          <Select
            label="TV market"
            helpText="Games of teams in your market are blacked out on ESPN+ and shown on local channels and streams instead."
            value={prefs.market ?? ''}
            onChange={(e) => setPrefs({ market: e.currentTarget.value || null })}
          >
            <option value="">Outside every team’s market</option>
            {MARKETS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Select>
        </Container>
      </Section>

      <Section title="What you have" divider="heavy">
        <Grid minColumnWidth="18rem" gap="large">
          {SERVICES.map((s) => (
            <Checkbox key={s.id} label={s.label} helpText={s.help} checked={prefs.services.includes(s.id)} onChange={() => toggleService(s.id)} />
          ))}
        </Grid>
      </Section>

      <Section title="Theme" divider="heavy">
        <Stack direction="row" gap="small" wrap role="group" aria-label="Theme">
          {THEME_CHOICES.map((o) => (
            <Toggle key={o.value} pressed={theme === o.value} onPressedChange={() => applyTheme(o.value)}>
              {o.label}
            </Toggle>
          ))}
        </Stack>
      </Section>
    </Stack>
  );
}
