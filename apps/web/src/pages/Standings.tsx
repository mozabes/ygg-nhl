import { useState } from 'react';
import { Button, Heading, Link, SimpleTable, Text } from '@mozabes/ygg-ui';
import { useNavigate } from 'react-router';
import { DIVISIONS, team, type Conference, type Standing } from '@ygg-nhl/shared';
import { Logo } from '../components/Logo';
import { useStandings } from '../lib/api';
import { formatLongDay } from '../lib/format';
import { usePrefs } from '../lib/prefs';

/** Points percentage: points over points available. */
const pct = (s: Standing) => (s.gp === 0 ? '.000' : (s.points / (s.gp * 2)).toFixed(3).replace(/^0/, ''));
const diff = (s: Standing) => (s.gf - s.ga > 0 ? `+${s.gf - s.ga}` : String(s.gf - s.ga));

/** One table: a division, or a wild-card group. `cut` puts a heavy rule after that many rows. */
function Table({ title, rows, mine, cut, label }: { title: string; rows: Standing[]; mine: string[]; cut?: number; label: string }) {
  const navigate = useNavigate();
  return (
    <section aria-label={label} className="std-block">
      <Heading level={3} className="disp conf-title">{title}</Heading>
      <div className="scroll">
        <SimpleTable bordered={false} header="rule" verticalAlign="middle" mono className="table">
          <thead>
            <tr>
              <th className="seed" aria-label="Rank" />
              <th className="team">Team</th>
              <th>GP</th>
              <th>W</th>
              <th>L</th>
              <th>OT</th>
              <th>PTS</th>
              <th>P%</th>
              <th>RW</th>
              <th>GF</th>
              <th>GA</th>
              <th>Diff</th>
              <th>Home</th>
              <th>Road</th>
              <th>L10</th>
              <th>Strk</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s, i) => {
              const cls = [mine.includes(s.team) && 'mine', cut !== undefined && i === cut - 1 && 'cut-playoff'].filter(Boolean).join(' ');
              const t = team(s.team);
              return (
                // The whole row opens the team; the name stays a real link for keyboards and screen readers.
                <tr key={s.team} className={`clickable ${cls}`} onClick={() => navigate(`/teams/${s.team}`)}>
                  <td className="seed">{i + 1}</td>
                  <td className="team">
                    <span className="with-dot">
                      <Link href={`/teams/${s.team}`}>
                        <Logo abbr={s.team} size={28} />
                        {t ? t.name : s.team}
                      </Link>
                      {mine.includes(s.team) && <span className="mine-dot" role="img" aria-label="following" />}
                    </span>
                  </td>
                  <td>{s.gp}</td>
                  <td>{s.wins}</td>
                  <td>{s.losses}</td>
                  <td>{s.otl}</td>
                  <td className="strong">{s.points}</td>
                  <td>{pct(s)}</td>
                  <td>{s.rw}</td>
                  <td>{s.gf}</td>
                  <td>{s.ga}</td>
                  <td>{diff(s)}</td>
                  <td>{s.home}</td>
                  <td>{s.road}</td>
                  <td>{s.lastTen}</td>
                  <td>{s.streak}</td>
                </tr>
              );
            })}
          </tbody>
        </SimpleTable>
      </div>
    </section>
  );
}

type View = 'division' | 'wildcard';

/** The wild-card picture: each division's top three, then everyone else in the conference by seed. */
function WildCard({ conf, rows, mine }: { conf: Conference; rows: Standing[]; mine: string[] }) {
  const divs = DIVISIONS.filter((d) => d.conf === conf);
  const top = divs.map((d) => ({ d, rows: rows.filter((r) => r.division === d.division).slice(0, 3) }));
  const inTop = new Set(top.flatMap((x) => x.rows.map((r) => r.team)));
  const rest = rows.filter((r) => r.conf === conf && !inTop.has(r.team));
  return (
    <div className="std-conf">
      <Heading level={2} className="disp h2 conf-head">{conf}</Heading>
      {top.map(({ d, rows: r }) => (
        <Table key={d.division} title={d.division} rows={r} mine={mine} label={`${d.division} top three`} />
      ))}
      <Table title="Wild card" rows={rest} mine={mine} cut={2} label={`${conf} wild card`} />
    </div>
  );
}

export function Standings() {
  const { data, isPending, error } = useStandings();
  const { teams } = usePrefs();
  const [view, setView] = useState<View>('division');
  const rows = data?.rows ?? [];
  return (
    <>
      <div className="daybar">
        <Heading level={1} className="disp h1">The Standings</Heading>
        <div className="btn-row" role="group" aria-label="Standings view">
          {(['division', 'wildcard'] as const).map((v) => (
            <Button key={v} className="btn" aria-pressed={view === v} onClick={() => setView(v)}>
              {v === 'division' ? 'Division' : 'Wild card'}
            </Button>
          ))}
        </div>
      </div>
      <div style={{ height: 56 }} />
      {isPending && <Text className="empty">Loading…</Text>}
      {error && <Text className="empty">Couldn’t load standings.</Text>}
      {data && rows.length === 0 && <Text className="empty">No standings yet. The server saves them after its first sync.</Text>}
      {rows.length > 0 && (
        <>
          <div className="conf-grid">
            {(['East', 'West'] as const).map((conf) =>
              view === 'wildcard' ? (
                <WildCard key={conf} conf={conf} rows={rows} mine={teams} />
              ) : (
                <div key={conf} className="std-conf">
                  <Heading level={2} className="disp h2 conf-head">{conf}</Heading>
                  {DIVISIONS.filter((d) => d.conf === conf).map((d) => (
                    <Table key={d.division} title={d.division} rows={rows.filter((r) => r.division === d.division)} mine={teams} cut={3} label={`${d.division} Division`} />
                  ))}
                </div>
              ),
            )}
          </div>
          <Text className="foot">
            {view === 'division'
              ? 'Heavy rule: the top three in each division make the playoffs.'
              : 'Each division’s top three make the playoffs, and so do the two best of the rest in each conference (heavy rule).'}{' '}
            Two points a win, one for an overtime or shootout loss (OT). RW: regulation wins, the first tiebreaker.{' '}
            <span className="mine-dot" aria-hidden="true" /> teams you follow.
            {data?.day && ` As of ${formatLongDay(data.day)}.`}
          </Text>
        </>
      )}
    </>
  );
}
