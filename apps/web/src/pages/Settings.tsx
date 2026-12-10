import { Button, Checkbox, Heading, Select, Text } from '@mozabes/ygg-ui';
import { TeamList } from '../components/TeamList';
import { MARKETS, SERVICES } from '@ygg-nhl/shared';
import { setPrefs, toggleService, usePrefs } from '../lib/prefs';
import { applyTheme, THEME_CHOICES, useTheme } from '../lib/theme';

export function Settings() {
  const prefs = usePrefs();
  const theme = useTheme();

  return (
    <>
      <Heading level={1} className="disp h1">Settings</Heading>
      <Text className="muted lede">Saved in this browser only. No account needed.</Text>
      <div className="settings">
        <section>
          <Heading level={2} className="disp h2">Teams you follow</Heading>
          <TeamList />
        </section>

        <section>
          <Heading level={2} className="disp h2">Where you watch from</Heading>
          <div className="narrow">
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
          </div>
        </section>

        <section>
          <Heading level={2} className="disp h2">What you have</Heading>
          <div className="services">
            {SERVICES.map((s) => (
              <Checkbox key={s.id} label={s.label} helpText={s.help} checked={prefs.services.includes(s.id)} onChange={() => toggleService(s.id)} />
            ))}
          </div>
        </section>

        <section>
          <Heading level={2} className="disp h2">Theme</Heading>
          <div className="btn-row" role="group" aria-label="Theme">
            {THEME_CHOICES.map((o) => (
              <Button
                key={o.value}
                className="btn"
                aria-pressed={theme === o.value}
                onClick={() => applyTheme(o.value)}
              >
                {o.label}
              </Button>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
