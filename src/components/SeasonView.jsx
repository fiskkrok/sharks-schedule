import { clock, minutes, signed } from '../lib/format';
import { useText } from '../text';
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
  const text = useText();
  const { games, team, seasonId } = season;
  const finals = games.filter(
    (game) => game.state === 'final' && game.type === 2
  );
  const lines = finals.filter((game) => game.line).map((game) => game.line);

  if (lines.length === 0) {
    return <p className="px-5 pt-7">{text.notPlayedYet(firstName)}</p>;
  }

  const sum = (key) =>
    lines.reduce((total, line) => total + (line[key] ?? 0), 0);
  const goals = sum('goals');
  const assists = sum('assists');
  const iceTime = lines.reduce((total, line) => total + minutes(line.toi), 0);
  const group = player.position === 'D' ? 'D' : 'F';
  const teamName = player.teamCommonName?.default ?? team;

  const figures = [
    [text.stat.goals, goals],
    [text.stat.assists, assists],
    [text.stat.points, goals + assists],
    [text.stat.plusMinus, signed(sum('plusMinus'))],
    [text.stat.toi, clock(iceTime / lines.length)],
    [text.stat.pimShort, sum('pim')],
  ];

  return (
    <>
      <Section title={text.regularSeason(seasonName(seasonId))}>
        <p>{text.playedOf(lines.length, finals.length)}</p>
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
      <Section title={text.iceTimeTitle}>
        <IceTimeChart games={finals} />
      </Section>
      <Section title={text.among[group](teamName)}>
        <TeammateBars
          team={team}
          season={seasonId}
          playerId={player.playerId}
          group={group}
        />
      </Section>
      <Section title={text.trackedTitle}>
        <EdgeStats playerId={player.playerId} season={seasonId} group={group} />
      </Section>
    </>
  );
}
