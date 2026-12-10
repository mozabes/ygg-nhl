import { AspectRatio, Button, Heading, Link, SimpleTable, Text } from '@mozabes/ygg-ui';
import { useParams } from 'react-router';
import { BOX_STATS, easternDay, classify, periodName, serviceLabel, type Broadcast, type PlayerGroup, type TeamBox } from '@ygg-nhl/shared';
import { columnsFor, SPLIT_STARTERS } from '../lib/box';
import { Logo } from '../components/Logo';
import { WatchBlock } from '../components/Watch';
import { useGame } from '../lib/api';
import { formatLongDay, statusText, teamName, tipTime, winner } from '../lib/format';

function PlayerTable({ group }: { group: PlayerGroup }) {
  const cols = columnsFor(group.name);
  const idx = cols.map(([label]) => group.labels.indexOf(label));
  const played = group.players.filter((p) => !p.dnp);
  const starters = SPLIT_STARTERS ? played.filter((p) => p.starter) : [];
  const rest = SPLIT_STARTERS ? played.filter((p) => !p.starter) : played;
  const out = group.players.filter((p) => p.dnp);
  const cells = (stats: string[]) => idx.map((i, k) => <td key={cols[k]![1]}>{i >= 0 ? (stats[i] ?? '') : ''}</td>);
  return (
    <div className="scroll box-group">
      <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono className="table players">
        <thead>
          <tr>
            <th className="team">{group.name}</th>
            {cols.map(([, h]) => <th key={h}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {[...starters, ...rest].map((p, i) => (
            <tr key={`${p.id}-${i}`} className={i === starters.length && starters.length > 0 ? 'bench-start' : ''}>
              <td className="player">
                {p.short}
                <span className="pos">{p.pos}</span>
              </td>
              {cells(p.stats)}
            </tr>
          ))}
          {out.map((p) => (
            <tr key={p.id} className="dnp">
              <td className="player">
                {p.short}
                <span className="pos">{p.pos}</span>
              </td>
              <td colSpan={cols.length} style={{ textAlign: 'left' }}>Did not play{p.reason ? ` · ${p.reason.toLowerCase()}` : ''}</td>
            </tr>
          ))}
          {group.totals.length > 0 && (
            <tr className="totals">
              <td className="player">Totals</td>
              {cells(group.totals)}
            </tr>
          )}
        </tbody>
      </SimpleTable>
    </div>
  );
}

function TeamPlayers({ box }: { box: TeamBox }) {
  return (
    <>
      <Heading level={3} className="box-team disp" style={{ fontSize: 24 }}>
        <Logo abbr={box.team} size={40} />
        {teamName(box.team)}
      </Heading>
      {box.groups.map((g) => (
        <PlayerTable key={g.name} group={g} />
      ))}
    </>
  );
}

const SCOPES: { scope: Broadcast['scope']; label: string }[] = [
  { scope: 'national', label: 'National' },
  { scope: 'away', label: 'Away market' },
  { scope: 'home', label: 'Home market' },
];

/** Higher wins unless the stat says otherwise. Compares the leading number of "11-37" style values. */
function leader(lowerIsBetter: boolean, a?: string, b?: string): 'a' | 'b' | null {
  const x = parseFloat(a ?? '');
  const y = parseFloat(b ?? '');
  if (Number.isNaN(x) || Number.isNaN(y) || x === y) return null;
  return (x > y) !== lowerIsBetter ? 'a' : 'b';
}

export function Game() {
  const id = useParams().id ?? '';
  const { data: g, isPending, error } = useGame(id);
  if (isPending) return <Text className="empty">Loading…</Text>;
  if (error || !g) return <Text className="empty">Game not found.</Text>;

  const win = winner(g);
  const periods = Math.max(3, g.homeLines.length, g.awayLines.length);
  const shootout = /SO/.test(g.detail);
  const away = g.box.find((b) => b.team === g.away);
  const home = g.box.find((b) => b.team === g.home);

  const side = (abbr: string, score: number | null, rec: string | null, cls: string) => (
    <div className={`side ${cls}`}>
      {/* Logo and name are one link to the team; display: contents keeps the column's spacing. */}
      <Link href={`/teams/${abbr}`} className="side-link">
        <Logo abbr={abbr} size={96} />
        <span className="kicker">{teamName(abbr)}</span>
      </Link>
      <span className={`disp big ${win && win !== abbr ? 'loser' : ''}`}>{score ?? abbr}</span>
      <span className="mono muted" style={{ fontSize: 13 }}>{rec ?? ''}</span>
    </div>
  );

  return (
    <>
      <Text className="mono muted meta">
        <Link href={g.day === easternDay() ? '/' : `/day/${g.day}`} className="day-link">{formatLongDay(g.day)}</Link> · {tipTime(g.start)}
        {g.venue && ` · ${g.venue}`}
      </Text>
      <div className="score-head">
        {side(g.away, g.awayScore, g.awayRecord, 'away')}
        <div className="mid">
          <div className={`disp ${g.state === 'in' ? 'accent' : ''}`} style={{ fontSize: 28 }}>{statusText(g)}</div>
          <div className="mono muted" style={{ fontSize: 13, marginTop: 14 }}>{g.away} at {g.home}</div>
        </div>
        {side(g.home, g.homeScore, g.homeRecord, 'home')}
      </div>

      {g.state !== 'post' && (
        <section className="section">
          <WatchBlock game={g} />
        </section>
      )}

      {g.highlights.length > 0 && (
        <section className="section">
          <Heading level={2} className="disp h2">Highlights</Heading>
          <AspectRatio className="video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${g.highlights[0]!.videoId}`}
              title={g.highlights[0]!.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </AspectRatio>
          <div className="btn-row video-links">
            {g.highlights.map((h) => (
              <Button key={h.videoId} className="btn" href={`https://www.youtube.com/watch?v=${h.videoId}`} target="_blank" rel="noreferrer">
                {h.kind === 'extended' ? 'Extended highlights' : 'Full game highlights'} on YouTube ↗
              </Button>
            ))}
          </div>
        </section>
      )}

      {g.state !== 'pre' && (
        <section className="section">
          <Heading level={2} className="disp h2">Line score</Heading>
          <div className="scroll">
            <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono className="table">
              <thead>
                <tr>
                  <th className="team">Team</th>
                  {Array.from({ length: periods }, (_, i) => <th key={i}>{periodName(i, periods, shootout)}</th>)}
                  <th>T</th>
                </tr>
              </thead>
              <tbody>
                {([['away', g.away, g.awayLines, g.awayScore], ['home', g.home, g.homeLines, g.homeScore]] as const).map(([k, abbr, lines, total]) => (
                  <tr key={k}>
                    <td className="team">{abbr}</td>
                    {Array.from({ length: periods }, (_, i) => <td key={i}>{lines[i] ?? '–'}</td>)}
                    <td style={{ fontWeight: 600 }}>{total ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </SimpleTable>
          </div>
        </section>
      )}

      {away && home && (away.groups.length > 0 || home.groups.length > 0) && (
        <section className="section">
          <Heading level={2} className="disp h2">Box score{g.state === 'in' ? ' · live' : ''}</Heading>
          <TeamPlayers box={away} />
          <TeamPlayers box={home} />
        </section>
      )}

      {away && home && (
        <section className="section">
          <Heading level={2} className="disp h2">Team stats</Heading>
          <div className="scroll">
            <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono className="table compare">
              <thead>
                <tr>
                  <th className="team">
                    <span className="compare-team">
                      {g.away}
                      <Logo abbr={g.away} size={28} />
                    </span>
                  </th>
                  <th style={{ textAlign: 'center' }} />
                  <th>
                    <span className="compare-team end">
                      <Logo abbr={g.home} size={28} />
                      {g.home}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {BOX_STATS.filter((s) => away.stats[s.key] !== undefined).map((s) => {
                  const lead = leader(s.lowerIsBetter ?? false, away.stats[s.key], home.stats[s.key]);
                  return (
                    <tr key={s.key}>
                      <td className={lead === 'a' ? 'lead' : ''}>{away.stats[s.key]}</td>
                      <td>{s.label}</td>
                      <td className={lead === 'b' ? 'lead' : ''}>{home.stats[s.key]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </SimpleTable>
          </div>
        </section>
      )}

      <section className="section thin">
        <Heading level={2} className="disp h2">Broadcasts</Heading>
        {g.broadcasts.length === 0 ? (
          <Text className="empty">None listed{g.state === 'pre' ? ' yet' : ''}.</Text>
        ) : (
          <div className="casts">
            {SCOPES.map(({ scope, label }) => {
              const list = g.broadcasts.filter((b) => b.scope === scope);
              if (list.length === 0) return null;
              return (
                <div key={scope}>
                  <div className="kicker muted">{label}</div>
                  <ul>
                    {list.map((b) => {
                      const c = classify(b.name);
                      return (
                        <li key={b.name}>
                          <span>{b.name}</span>
                          <span className="muted mono" style={{ fontSize: 12 }}>{c.known ? serviceLabel(c.services[0]!) : 'unknown'}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
