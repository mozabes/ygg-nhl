import { Container, Link, PageHeader, Section, Stack, Text } from '@mozabes/ygg-ui';

/** Placeholder copy, marked so it's easy to find and replace. */
function Draft({ children }: { children: string }) {
  return <Text tone="muted">[Draft] {children}</Text>;
}

/** Why the site exists. Scaffolded: Mike fills in the words. */
export function About() {
  return (
    <Stack gap="4xLarge">
      <PageHeader title="About this site" size="6xLarge" subtitle={<Text as="span" tone="muted">Why ygg-nhl exists.</Text>} />
      <Container size="small" centered={false} gutter={false}>
        <Stack gap="3xLarge">
          <Section title="Why this exists" size="medium">
            <Draft>The short version: I wanted one place that answers “when is the game, and where can I watch it?”</Draft>
          </Section>
          <Section title="Why is this so hard?" size="medium">
            <Draft>The rant: regional networks folding into team apps and over-the-air stations, ESPN+ blackouts, national exclusives on ESPN, ABC and TNT, and listings posted the day of the game.</Draft>
          </Section>
          <Section title="What this site does about it" size="medium">
            <Draft>Follow your teams, say where you live and what you pay for, and every game tells you how you can watch it.</Draft>
          </Section>
          <Section title="Where the data comes from" size="medium">
            <Text>
              Schedules, scores, standings and box scores come from ESPN’s public data; highlights are the NHL’s own videos on YouTube. TV listings
              are whatever the schedule says, run through hand-written rules about who can see what. Nothing here is official.
            </Text>
          </Section>
          <Text tone="muted">
            Built with <Link href="https://mozabes.github.io/ygg-ui/">ygg-ui</Link>.
          </Text>
        </Stack>
      </Container>
    </Stack>
  );
}
