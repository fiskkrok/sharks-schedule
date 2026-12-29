import { useState } from 'react';
import { capital, hourOf } from '../lib/format';
import { useText } from '../text';
import TeamLogo from './TeamLogo';

const FIRST = 5;

function detail(text, game) {
  if (game.state === 'final') {
    if (game.played === 'no') return text.didNotPlay;
    if (game.played === 'unknown') return text.statsPending;
    return `${text.points(game.line)}, ${game.line.toi}`;
  }
  if (game.state === 'postponed') return text.postponed;
  if (game.state === 'cancelled') return text.cancelled;
  if (game.type === 1) return text.preseason;
  if (game.type === 3) return text.playoffs;
  return game.timeKnown && hourOf(game.start) < 6 ? text.overnight : null;
}

function rightSide(text, game) {
  if (game.state === 'live') return text.live;
  if (game.state !== 'upcoming') return '–';
  return game.timeKnown ? text.time(game.start) : text.timeUnknownShort;
}

function Row({ game, mode, showTeam, onOpen }) {
  const text = useText();
  const info = detail(text, game);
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
          {capital(text.day(game.start))}
        </span>
        <TeamLogo team={game.them} mode={mode} />
        <span className="min-w-0">
          <span className="block font-semibold">
            {text.opponentShort(game)}
          </span>
          {(info || showTeam) && (
            <span
              className={`block text-[0.9375rem] ${scored ? 'font-semibold text-accent' : 'text-muted'}`}
            >
              {showTeam && text.forTeam(game.us.name)}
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
                {text.result[game.result]}
              </span>
            </>
          ) : (
            <span className="font-display text-2xl leading-none font-bold tabular-nums">
              {rightSide(text, game)}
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
  const text = useText();
  const [all, setAll] = useState(false);
  const shown = all ? games : games.slice(0, FIRST);
  const months = groupByMonth(shown, text.month);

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
          <h3 className="px-5 pt-3 pb-1.5 text-muted">{capital(month)}</h3>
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
          {all ? text.showFewer(FIRST) : text.showAll(games.length)}
        </button>
      )}
    </section>
  );
}

function groupByMonth(games, monthOf) {
  const months = new Map();
  for (const game of games) {
    const month = monthOf(game.start);
    months.set(month, [...(months.get(month) ?? []), game]);
  }
  return [...months];
}
