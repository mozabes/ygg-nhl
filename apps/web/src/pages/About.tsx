import { Heading, Link, Text } from '@mozabes/ygg-ui';

/** Placeholder copy, marked so it's easy to find and replace. */
function Draft({ children }: { children: string }) {
  return <Text className="muted draft">[Draft] {children}</Text>;
}

/** Why the site exists. Scaffolded: Mike fills in the words. */
export function About() {
  return (
    <div className="about">
      <Heading level={1} className="disp h1">About this site</Heading>
      <Text className="muted lede">Why ygg-nhl exists.</Text>

      <section>
        <Heading level={2} className="disp h2">Why this exists</Heading>
        <Draft>The short version: I wanted one place that answers “when is the game, and where can I watch it?”</Draft>
      </section>

      <section>
        <Heading level={2} className="disp h2">Why is this so hard?</Heading>
        <Draft>The rant: regional networks folding into team apps and over-the-air stations, ESPN+ blackouts, national exclusives on ESPN, ABC and TNT, and listings posted the day of the game.</Draft>
      </section>

      <section>
        <Heading level={2} className="disp h2">What this site does about it</Heading>
        <Draft>Follow your teams, say where you live and what you pay for, and every game tells you how you can watch it.</Draft>
      </section>

      <section>
        <Heading level={2} className="disp h2">Where the data comes from</Heading>
        <Text>
          Schedules, scores, standings and box scores come from ESPN’s public data; highlights are the NHL’s own videos on YouTube. TV listings
          are whatever the schedule says, run through hand-written rules about who can see what. Nothing here is official.
        </Text>
      </section>

      <section>
        <Text className="muted">
          Built with <Link href="https://mozabes.github.io/ygg-ui/">ygg-ui</Link>.
        </Text>
      </section>
    </div>
  );
}
