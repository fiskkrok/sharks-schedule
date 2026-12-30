import { useAsync } from '../hooks/useAsync';
import { api } from '../api';
import { capital, signed } from '../lib/format';
import { findLine } from '../lib/season';
import { winEstimate } from '../lib/winEstimate';
import { useText } from '../text';
import Sheet from './Sheet';
import TeamLogo from './TeamLogo';

const Facts = ({ rows }) => (
  <dl>
    {rows
      .filter(
        ([, value]) => value !== null && value !== undefined && value !== ''
      )
      .map(([label, value]) => (
        <div
          key={label}
          className="flex justify-between gap-6 border-t border-line py-2"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="text-right font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
  </dl>
);

const record = (row) =>
  row ? `${row.wins}–${row.losses}–${row.otLosses}` : null;

function Preview({ game, standings }) {
  const text = useText();
  const us = standings[game.us.abbrev];
  const them = standings[game.them.abbrev];
  const chance = winEstimate({
    us,
    them,
    home: game.home,
    neutral: game.neutral,
  });
  return (
    <>
      <Facts
        rows={[
          [text.venue, game.venue],
          [text.record(game.us.name), record(us)],
          [text.record(game.them.name), record(them)],
          [
            text.goalDifference(game.us.name),
            us && signed(us.goalDifferential),
          ],
          [
            text.goalDifference(game.them.name),
            them && signed(them.goalDifferential),
          ],
          [
            text.winChanceLabel,
            chance === null ? null : text.about(text.percent(chance)),
          ],
          [text.tv, game.tv.join(', ')],
        ]}
      />
      {chance !== null && (
        <p className="border-t border-line pt-3 text-[0.9375rem] text-muted">
          {text.winChanceNote}
        </p>
      )}
    </>
  );
}

function Report({ game, playerId, firstName }) {
  const text = useText();
  const { data, error } = useAsync(api.boxscore, game.id);
  const line = findLine(data, playerId);

  if (!data && !error)
    return <p className="text-muted">{text.loadingBoxscore}</p>;
  if (error) {
    return <p>{text.boxscoreFailed}</p>;
  }
  return (
    <>
      <h3 className="pb-2 font-display text-2xl font-bold">
        {line ? text.hisGame(firstName) : text.heDidNotPlay(firstName)}
      </h3>
      {line && (
        <Facts
          rows={[
            [text.stat.toi, line.toi],
            [text.stat.shifts, line.shifts],
            [text.stat.goals, line.goals],
            [text.stat.assists, line.assists],
            [text.stat.plusMinus, signed(line.plusMinus)],
            [text.stat.shots, line.sog],
            [text.stat.hits, line.hits],
            [text.stat.blocked, line.blockedShots],
            [text.stat.takeaways, line.takeaways],
            [text.stat.giveaways, line.giveaways],
            [text.stat.pim, line.pim],
          ]}
        />
      )}
    </>
  );
}

export default function GameDialog({
  game,
  standings,
  playerId,
  firstName,
  mode,
  onClose,
}) {
  const text = useText();
  const final = game.state === 'final';
  const day = capital(text.day(game.start));
  return (
    <Sheet
      title={`${game.us.name} ${text.opponent(game)}`}
      above={game.timeKnown ? `${day}, ${text.time(game.start)}` : day}
      onClose={onClose}
    >
      {final && (
        <p className="my-4 flex items-center gap-3">
          <TeamLogo team={game.us} mode={mode} className="size-11" />
          <span className="font-display text-5xl leading-none font-extrabold whitespace-nowrap tabular-nums">
            {game.us.score}–{game.them.score}
          </span>
          <TeamLogo team={game.them} mode={mode} className="size-11" />
          <span className="text-muted">
            {game.ending
              ? `${text.result[game.result === 'win' ? 'win' : 'loss']}${text.ending[game.ending]}`
              : text.result[game.result]}
          </span>
        </p>
      )}

      <div className="mt-4">
        {final ? (
          <Report game={game} playerId={playerId} firstName={firstName} />
        ) : (
          <Preview game={game} standings={standings} />
        )}
      </div>

      {(game.recap || game.page) && (
        <a
          href={game.recap ?? game.page}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4"
        >
          {game.recap ? text.highlights : text.gamePage}
        </a>
      )}
    </Sheet>
  );
}
