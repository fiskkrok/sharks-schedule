import { findLine } from '../lib/season';
import { winEstimate } from '../lib/winEstimate';
import { useText } from '../text';
import TeamLogo from './TeamLogo';

const HEADLINE = 'font-display text-6xl leading-[0.95] font-extrabold';

const periodName = (text, { number, periodType, maxRegulationPeriods = 3 }) => {
  if (periodType === 'SO') return text.shootout;
  if (periodType === 'OT') return text.overtime(number - maxRegulationPeriods);
  return text.period(number);
};

function Live({ live, playerId, firstName, mode }) {
  const text = useText();
  const { game, boxscore } = live;
  const [us, them] = game.home
    ? [boxscore.homeTeam, boxscore.awayTeam]
    : [boxscore.awayTeam, boxscore.homeTeam];
  const line = findLine(boxscore, playerId);
  const { clock, periodDescriptor } = boxscore;
  const period = periodName(text, periodDescriptor);

  return (
    <section aria-live="polite" className="px-5 pt-7 pb-6">
      <p className="font-semibold text-accent">
        {text.live},{' '}
        {clock?.inIntermission
          ? text.intermission(period)
          : `${period} ${clock?.timeRemaining ?? ''}`}
      </p>
      <p className="mt-1 flex items-center gap-4">
        <span className={`${HEADLINE} tabular-nums`}>
          {us.score ?? 0}–{them.score ?? 0}
        </span>
        <TeamLogo team={game.them} mode={mode} className="size-12" />
        <span>{text.opponentLine(game)}</span>
      </p>
      <p className="mt-3">
        {line ? (
          <>
            <strong>{firstName}:</strong>{' '}
            {[
              text.points(line).toLowerCase(),
              text.onIce(line.toi),
              text.shots(line.sog),
              text.hits(line.hits),
              text.blocks(line.blockedShots),
            ].join(', ')}
          </>
        ) : (
          text.notInLineup(firstName)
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
  const text = useText();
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
            {text.spokenDay(next.start, now)}{' '}
            <span className="whitespace-nowrap">
              {next.timeKnown ? text.time(next.start) : text.timeUnknown}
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
                {text.opponentLine(next)}
              </span>
              <span className="block text-muted">
                {next.timeKnown && `${text.countdown(next.start, now)}. `}
                {chance !== null && text.winChance(text.percent(chance))}
              </span>
            </span>
          </button>
        </>
      ) : (
        <>
          <h2 className={HEADLINE}>{text.noneScheduled}</h2>
          <p className="mt-3 text-muted">{text.noneScheduledBody}</p>
        </>
      )}
      {last && (
        <button
          type="button"
          onClick={() => onOpen(last)}
          className="mt-5 block w-full border-t border-line pt-4 text-left"
        >
          <span className="font-semibold">
            {text.lastGame(text.resultLong[last.result])} {last.us.score}–
            {last.them.score}
          </span>{' '}
          {text.opponent(last)}.{' '}
          <span className="text-muted">
            {lineSummary(text, last, firstName)}
          </span>
        </button>
      )}
    </section>
  );
}

function lineSummary(text, game, firstName) {
  if (game.played === 'no') return `${text.heDidNotPlay(firstName)}.`;
  if (game.played === 'unknown') return `${text.hisStatsPending(firstName)}.`;
  const points = text.points(game.line).toLowerCase();
  return `${firstName}: ${points}, ${text.onIce(game.line.toi)}.`;
}
