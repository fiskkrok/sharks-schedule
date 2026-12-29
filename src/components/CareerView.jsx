import { careerRows, gamesByTeam, nextMilestones } from '../lib/career';
import { ordinal, signed } from '../lib/format';
import { TEAMS, teamColours } from '../lib/teams';
import { buildTheme, legibleOn } from '../lib/theme';

const Section = ({ title, children }) => (
  <section className="px-5 pt-9">
    <h2 className="mb-3 font-display text-3xl font-bold">{title}</h2>
    {children}
  </section>
);

function Milestones({ totals }) {
  return (
    <ul>
      {nextMilestones(totals).map((item) => (
        <li
          key={item.key}
          className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-t border-line py-3"
        >
          <span className="font-semibold">
            {item.target} NHL {item.unit}
          </span>
          <span>{item.leftLabel}</span>
          <span
            aria-hidden="true"
            className="col-span-2 mt-2 block h-1.5 bg-line"
          >
            <span
              className="block h-full bg-accent"
              style={{ width: `${item.progress * 100}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

function TeamStrip({ seasonTotals, currentTeam, mode }) {
  const teams = gamesByTeam(seasonTotals);
  const { page } = buildTheme(currentTeam, mode);
  const colour = (abbrev) => legibleOn(page, teamColours(abbrev).accent, 3);
  return (
    <>
      <div aria-hidden="true" className="flex h-14 gap-0.5">
        {teams.map((team, index) => (
          <div
            key={index}
            style={{ flexGrow: team.games, background: colour(team.abbrev) }}
          />
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {teams.map((team, index) => (
          <li key={index} className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
              style={{ background: colour(team.abbrev) }}
            />
            <span className="flex-1">{team.name}</span>
            <span className="tabular-nums">{team.games} games</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const Cell = ({ children, className = '' }) => (
  <td className={`py-2.5 pl-3 text-right tabular-nums ${className}`}>
    {children ?? '–'}
  </td>
);

function SeasonTable({ rows, league = false }) {
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full">
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-2 text-left font-normal">
              Season
            </th>
            {[
              ['GP', 'Games played'],
              ['G', 'Goals'],
              ['A', 'Assists'],
              ['P', 'Points'],
              ['+/−', 'Plus/minus'],
            ].map(([short, long]) => (
              <th
                key={short}
                scope="col"
                className="py-2 pl-3 text-right font-normal"
              >
                <abbr title={long} className="no-underline">
                  {short}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-line align-top">
              <th scope="row" className="py-2.5 text-left font-normal">
                <span className="block font-semibold">
                  {league ? row.fullTeam : row.team}
                </span>
                <span className="text-[0.9375rem] text-muted">
                  {row.season}
                  {league ? ` ${row.league}` : ''}
                  {row.playoffs ? ' playoffs' : ''}
                </span>
              </th>
              <Cell>{row.games}</Cell>
              <Cell>{row.goals}</Cell>
              <Cell>{row.assists}</Cell>
              <Cell className="font-semibold">{row.points}</Cell>
              <Cell>
                {row.plusMinus === undefined ? null : signed(row.plusMinus)}
              </Cell>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CareerView({ player, team, mode }) {
  const { nhl, other } = careerRows(player.seasonTotals);
  const totals = player.careerTotals.regularSeason;
  const draft = player.draftDetails;
  const drafter =
    draft && Object.keys(TEAMS).includes(draft.teamAbbrev)
      ? (gamesByTeam(player.seasonTotals).find(
          (t) => t.abbrev === draft.teamAbbrev
        )?.name ?? draft.teamAbbrev)
      : draft?.teamAbbrev;

  return (
    <>
      <Section title="Next milestones">
        <Milestones totals={totals} />
      </Section>
      <Section title={`${totals.gamesPlayed} NHL games`}>
        <TeamStrip
          seasonTotals={player.seasonTotals}
          currentTeam={team}
          mode={mode}
        />
        {draft && (
          <p className="mt-4 text-muted">
            Drafted {ordinal(draft.overallPick)} overall in {draft.year} by the{' '}
            {drafter}.
          </p>
        )}
      </Section>
      <Section title="Season by season">
        <SeasonTable rows={nhl} />
      </Section>
      <section className="px-5 pt-6">
        <details>
          <summary className="min-h-11 cursor-pointer py-2.5 font-semibold text-accent underline underline-offset-4">
            Sweden, juniors, the AHL and national teams
          </summary>
          <SeasonTable rows={other} league />
        </details>
      </section>
    </>
  );
}
