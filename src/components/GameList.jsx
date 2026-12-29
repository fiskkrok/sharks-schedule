import { useState } from 'react';
import {
  formatDay,
  formatMonth,
  formatTime,
  pointsSummary,
} from '../lib/format';
import TeamLogo from './TeamLogo';

const FIRST = 5;

function detail(game) {
  if (game.state === 'final') {
    if (game.played === 'no') return 'Did not play';
    if (game.played === 'unknown') return 'Stats not in yet';
    return `${pointsSummary(game.line)}, ${game.line.toi}`;
  }
  if (game.state === 'postponed') return 'Postponed';
  if (game.state === 'cancelled') return 'Cancelled';
  if (game.type === 1) return 'Preseason';
  if (game.type === 3) return 'Playoffs';
  return game.timeKnown && Number(formatTime(game.start).slice(0, 2)) < 6
    ? 'Overnight'
    : null;
}

function Row({ game, mode, showTeam, onOpen }) {
  const info = detail(game);
  const final = game.state === 'final';
  const scored = final && game.line?.goals + game.line?.assists > 0;

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(game)}
        className="grid w-full grid-cols-[5.5rem_2.25rem_1fr_auto] items-center gap-x-3 border-t border-line px-5 py-3 text-left hover:bg-raised"
      >
        <span className="whitespace-nowrap text-muted">
          {formatDay(game.start)}
        </span>
        <TeamLogo team={game.them} mode={mode} />
        <span className="min-w-0">
          <span className="block font-semibold">
            {game.home || game.neutral ? 'vs' : 'at'} {game.them.name}
          </span>
          {(info || showTeam) && (
            <span
              className={`block text-[0.9375rem] ${scored ? 'font-semibold text-accent' : 'text-muted'}`}
            >
              {showTeam && `For ${game.us.name}. `}
              {info}
            </span>
          )}
        </span>
        <span className="text-right">
          {final ? (
            <>
              <span className="block font-display text-2xl leading-none font-bold tabular-nums">
                {game.us.score}–{game.them.score}
              </span>
              <span className="text-[0.9375rem] text-muted">
                {game.result === 'Overtime loss' ? 'OT loss' : game.result}
              </span>
            </>
          ) : (
            <span className="font-display text-2xl leading-none font-bold tabular-nums">
              {game.state === 'live'
                ? 'Live'
                : game.state !== 'upcoming'
                  ? '–'
                  : game.timeKnown
                    ? formatTime(game.start)
                    : 'TBD'}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

export default function GameList({
  title,
  games,
  currentTeam,
  mode,
  empty,
  action,
  children,
  onOpen,
}) {
  const [all, setAll] = useState(false);
  const shown = all ? games : games.slice(0, FIRST);
  const months = groupByMonth(shown);

  return (
    <section className="pt-7">
      <div className="flex items-center justify-between gap-4 px-5">
        <h2 className="font-display text-3xl font-bold">{title}</h2>
        {action}
      </div>
      {children}
      {games.length === 0 && <p className="px-5 pt-1 text-muted">{empty}</p>}
      {months.map(([month, rows]) => (
        <div key={month}>
          <h3 className="px-5 pt-3 pb-1.5 text-muted">{month}</h3>
          <ul className="border-b border-line">
            {rows.map((game) => (
              <Row
                key={game.id}
                game={game}
                mode={mode}
                showTeam={game.team !== currentTeam}
                onOpen={onOpen}
              />
            ))}
          </ul>
        </div>
      ))}
      {games.length > FIRST && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="min-h-11 px-5 py-2.5 font-semibold text-accent underline underline-offset-4"
        >
          {all ? `Show the ${FIRST} nearest` : `Show all ${games.length} games`}
        </button>
      )}
    </section>
  );
}

function groupByMonth(games) {
  const months = new Map();
  for (const game of games) {
    const month = formatMonth(game.start);
    months.set(month, [...(months.get(month) ?? []), game]);
  }
  return [...months];
}
