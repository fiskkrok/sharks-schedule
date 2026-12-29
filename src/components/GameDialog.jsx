import { useAsync } from '../hooks/useAsync';
import { api } from '../api';
import { formatDay, formatTime, signed } from '../lib/format';
import { findLine } from '../lib/season';
import { winEstimate } from '../lib/winEstimate';
import { opponent } from './NextGame';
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
          ['Where', game.venue],
          [`${game.us.name} record`, record(us)],
          [`${game.them.name} record`, record(them)],
          [
            `${game.us.name} goal difference`,
            us && signed(us.goalDifferential),
          ],
          [
            `${game.them.name} goal difference`,
            them && signed(them.goalDifferential),
          ],
          [
            'Win chance',
            chance === null ? null : `About ${Math.round(chance * 100)}%`,
          ],
          ['North American TV', game.tv.join(', ')],
        ]}
      />
      {chance !== null && (
        <p className="border-t border-line pt-3 text-[0.9375rem] text-muted">
          The win chance is a rough estimate from season goal difference and
          home ice.
        </p>
      )}
    </>
  );
}

function Report({ game, playerId, firstName }) {
  const { data, error } = useAsync(api.boxscore, game.id);
  const line = findLine(data, playerId);

  if (!data && !error)
    return <p className="text-muted">Loading the boxscore…</p>;
  if (error) {
    return (
      <p>
        The boxscore didn&apos;t load. Close this and open the game again to
        retry.
      </p>
    );
  }
  return (
    <>
      <h3 className="pb-2 font-display text-2xl font-bold">
        {line ? `${firstName}'s game` : `${firstName} did not play`}
      </h3>
      {line && (
        <Facts
          rows={[
            ['Ice time', line.toi],
            ['Shifts', line.shifts],
            ['Goals', line.goals],
            ['Assists', line.assists],
            ['Plus/minus', signed(line.plusMinus)],
            ['Shots', line.sog],
            ['Hits', line.hits],
            ['Blocked shots', line.blockedShots],
            ['Takeaways', line.takeaways],
            ['Giveaways', line.giveaways],
            ['Penalty minutes', line.pim],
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
  const final = game.state === 'final';
  const day = formatDay(game.start);
  return (
    <Sheet
      title={`${game.us.name} ${opponent(game)}`}
      above={game.timeKnown ? `${day}, ${formatTime(game.start)}` : day}
      onClose={onClose}
    >
      {final && (
        <p className="my-4 flex items-center gap-3">
          <TeamLogo team={game.us} mode={mode} className="size-11" />
          <span className="font-display text-5xl leading-none font-extrabold tabular-nums">
            {game.us.score}–{game.them.score}
          </span>
          <TeamLogo team={game.them} mode={mode} className="size-11" />
          <span className="text-muted">
            {game.result}
            {game.ending === 'SO' && ' after a shootout'}
            {game.ending === 'OT' && game.result === 'Win' && ' in overtime'}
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
          {game.recap
            ? 'Watch the highlights on NHL.com'
            : 'Game page on NHL.com'}
        </a>
      )}
    </Sheet>
  );
}
