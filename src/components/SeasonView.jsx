import { clock, minutes, signed } from '../lib/format';
import EdgeStats from './EdgeStats';
import IceTimeChart from './IceTimeChart';
import TeammateBars from './TeammateBars';

const seasonName = (id) => `${String(id).slice(0, 4)}–${String(id).slice(6)}`;

const Section = ({ title, children }) => (
  <section className="px-5 pt-9">
    <h2 className="mb-3 font-display text-3xl font-bold">{title}</h2>
    {children}
  </section>
);

export default function SeasonView({ season, player, firstName }) {
  const { games, team, seasonId } = season;
  const finals = games.filter(
    (game) => game.state === 'final' && game.type === 2
  );
  const lines = finals.filter((game) => game.line).map((game) => game.line);

  if (lines.length === 0) {
    return (
      <p className="px-5 pt-7">
        {firstName} hasn&apos;t played an NHL game this season yet. Earlier
        seasons are under Career.
      </p>
    );
  }

  const sum = (key) =>
    lines.reduce((total, line) => total + (line[key] ?? 0), 0);
  const goals = sum('goals');
  const assists = sum('assists');
  const iceTime = lines.reduce((total, line) => total + minutes(line.toi), 0);
  const group = player.position === 'D' ? 'defensemen' : 'forwards';
  const teamName = player.teamCommonName?.default ?? team;

  const figures = [
    ['Goals', goals],
    ['Assists', assists],
    ['Points', goals + assists],
    ['Plus/minus', signed(sum('plusMinus'))],
    ['Ice time', clock(iceTime / lines.length)],
    ['Penalty min', sum('pim')],
  ];

  return (
    <>
      <Section title={`${seasonName(seasonId)} regular season`}>
        <p>
          Played {lines.length} of {finals.length} games.
        </p>
        <dl className="mt-4 grid grid-cols-3 gap-y-5 border-y border-line py-4">
          {figures.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-[0.9375rem] text-muted">{label}</dt>
              <dd className="font-display text-4xl leading-none font-bold">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Ice time per game">
        <IceTimeChart games={finals} />
      </Section>
      <Section title={`Among ${teamName} ${group}`}>
        <TeammateBars
          team={team}
          teamName={group}
          season={seasonId}
          playerId={player.playerId}
          position={player.position}
        />
      </Section>
      <Section title="Tracked on the ice">
        <EdgeStats playerId={player.playerId} season={seasonId} group={group} />
      </Section>
    </>
  );
}
