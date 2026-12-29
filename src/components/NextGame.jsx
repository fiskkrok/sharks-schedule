import {
  countdown,
  formatTime,
  plural,
  pointsSummary,
  spokenDay,
} from '../lib/format';
import { findLine } from '../lib/season';
import { winEstimate } from '../lib/winEstimate';
import TeamLogo from './TeamLogo';

const HEADLINE = 'font-display text-6xl leading-[0.95] font-extrabold';

export const opponent = (game) =>
  `${game.neutral || game.home ? 'vs' : 'at'} ${game.them.place} ${game.them.name}`;

const periodName = ({ number, periodType, maxRegulationPeriods = 3 }) => {
  if (periodType === 'SO') return 'Shootout';
  if (periodType === 'OT') {
    const overtime = number - maxRegulationPeriods;
    return overtime > 1 ? `Overtime ${overtime}` : 'Overtime';
  }
  return ['1st period', '2nd period', '3rd period'][number - 1] ?? '';
};

function Live({ live, playerId, firstName, mode }) {
  const { game, boxscore } = live;
  const [us, them] = game.home
    ? [boxscore.homeTeam, boxscore.awayTeam]
    : [boxscore.awayTeam, boxscore.homeTeam];
  const line = findLine(boxscore, playerId);
  const { clock, periodDescriptor } = boxscore;
  const period = periodName(periodDescriptor);

  return (
    <section aria-live="polite" className="px-5 pt-7 pb-6">
      <p className="font-semibold text-accent">
        Live, {period}
        {clock?.inIntermission
          ? ' intermission'
          : ` ${clock?.timeRemaining ?? ''}`}
      </p>
      <p className="mt-1 flex items-center gap-4">
        <span className={`${HEADLINE} tabular-nums`}>
          {us.score ?? 0}–{them.score ?? 0}
        </span>
        <TeamLogo team={game.them} mode={mode} className="size-12" />
        <span>{opponent(game)}</span>
      </p>
      <p className="mt-3">
        {line ? (
          <>
            <strong>{firstName}:</strong> {pointsSummary(line)}, {line.toi} on
            the ice, {plural(line.sog, 'shot')}, {plural(line.hits, 'hit')},{' '}
            {plural(line.blockedShots, 'block')}
          </>
        ) : (
          `${firstName} isn't in the lineup tonight.`
        )}
      </p>
    </section>
  );
}

export default function NextGame({
  live,
  next,
  last,
  standings,
  now,
  playerId,
  firstName,
  mode,
  onOpen,
}) {
  if (live) {
    return (
      <Live live={live} playerId={playerId} firstName={firstName} mode={mode} />
    );
  }

  const chance =
    next &&
    winEstimate({
      us: standings[next.us.abbrev],
      them: standings[next.them.abbrev],
      home: next.home,
      neutral: next.neutral,
    });

  return (
    <section className="px-5 pt-7 pb-6">
      {next ? (
        <>
          <h2 className={HEADLINE}>
            {spokenDay(next.start, now)}{' '}
            <span className="whitespace-nowrap">
              {next.timeKnown ? formatTime(next.start) : 'time not set'}
            </span>
          </h2>
          <button
            type="button"
            onClick={() => onOpen(next)}
            className="mt-4 flex w-full items-center gap-3 text-left"
          >
            <TeamLogo team={next.them} mode={mode} className="size-12" />
            <span>
              <span className="block text-lg leading-snug font-semibold">
                {opponent(next)}
              </span>
              <span className="block text-muted">
                {next.timeKnown && `${countdown(next.start, now)}. `}
                {chance !== null &&
                  `Win chance about ${Math.round(chance * 100)}%`}
              </span>
            </span>
          </button>
        </>
      ) : (
        <>
          <h2 className={HEADLINE}>No games scheduled</h2>
          <p className="mt-3 text-muted">
            New games show up here as soon as the NHL publishes them.
          </p>
        </>
      )}
      {last && (
        <button
          type="button"
          onClick={() => onOpen(last)}
          className="mt-5 block w-full border-t border-line pt-4 text-left"
        >
          <span className="font-semibold">
            Last game: {last.result.toLowerCase()} {last.us.score}–
            {last.them.score}
          </span>{' '}
          {opponent(last)}.{' '}
          <span className="text-muted">{lineSummary(last, firstName)}</span>
        </button>
      )}
    </section>
  );
}

export function lineSummary(game, firstName) {
  if (game.played === 'no') return `${firstName} did not play.`;
  if (game.played === 'unknown') return `${firstName}'s stats aren't in yet.`;
  return `${firstName}: ${pointsSummary(game.line).toLowerCase()}, ${game.line.toi} on the ice.`;
}
