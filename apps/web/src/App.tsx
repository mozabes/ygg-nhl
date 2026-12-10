import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Link as RouterLink, Navigate, Route, Routes, useLocation } from 'react-router';
import { Container, EmptyState, LinkProvider, Link, matchHref, SiteFooter, Stack, Text, type LinkComponentProps } from '@mozabes/ygg-ui';
import type { ReactNode } from 'react';
import { Masthead } from './components/Masthead';
import { About } from './pages/About';
import { Day } from './pages/Day';
import { Game } from './pages/Game';
import { Settings } from './pages/Settings';
import { Standings } from './pages/Standings';
import { Team } from './pages/Team';

const queries = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, retry: 1 } } });

/** ygg-ui renders every internal link (Link, Button href, Card href) through the router. */
function AppLink({ href, download, ...rest }: LinkComponentProps) {
  // Downloads are plain anchors (ygg-ui never routes them); react-router's Link has no `download`.
  if (download) return <a href={href} download={download === true ? '' : download} {...rest} />;
  return <RouterLink to={href} {...rest} />;
}

function Routing({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <LinkProvider component={AppLink} isActive={(href, end) => matchHref(pathname, href, end)}>
      {children}
    </LinkProvider>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queries}>
      <BrowserRouter>
        <Routing>
          <Container size="custom" className="page">
            <Masthead />
            <main>
              <Routes>
                <Route path="/" element={<Day />} />
                <Route path="/day/:day" element={<Day />} />
                <Route path="/standings" element={<Standings />} />
                <Route path="/teams" element={<Navigate to="/settings" replace />} />
                <Route path="/teams/:abbr" element={<Team />} />
                <Route path="/games/:id" element={<Game />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/about" element={<About />} />
                <Route path="*" element={<EmptyState title="Nothing here" />} />
              </Routes>
            </main>
            <SiteFooter
              className="site-foot"
              end={
                <Stack direction="row" gap="large" wrap as="span">
                  <Text as="span" size="inherit" tone="muted">Data from ESPN · Highlights from the NHL on YouTube</Text>
                  <Link href="/about">About this site</Link>
                </Stack>
              }
            >
              Made by <Link href="https://mikeobrien.io">Mike O’Brien</Link> with <Link href="https://mozabes.github.io/ygg-ui/">ygg-ui</Link>.
            </SiteFooter>
          </Container>
        </Routing>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
