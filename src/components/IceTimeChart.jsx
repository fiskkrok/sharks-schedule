import { useState } from 'react';
import { clock, formatDay, minutes, pointsSummary } from '../lib/format';

const HEIGHT = 168;

/** One column per team game this season. Missed games leave a gap. */
export default function IceTimeChart({ games }) {
  const [active, setActive] = useState(null);

  const played = games.filter((game) => game.line);
  const times = played.map((game) => minutes(game.line.toi));
  const average = times.reduce((sum, t) => sum + t, 0) / times.length;
  const top = Math.ceil(Math.max(...times) / 5) * 5;
  const ticks = [10, 20, 30].filter((tick) => tick <= top);
  const y = (value) => `${(value / top) * 100}%`;

  const pick = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(
      ((event.clientX - box.left) / box.width) * games.length
    );
    setActive(Math.min(games.length - 1, Math.max(0, index)));
  };
  const step = (event) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    setActive((index) =>
      Math.min(games.length - 1, Math.max(0, (index ?? games.length) + move))
    );
  };

  const game = games[active];
  return (
    <figure>
      <p className="min-h-13" aria-live="polite">
        {game ? (
          <>
            <strong>{game.line ? game.line.toi : 'Did not play'}</strong>{' '}
            {game.home ? 'vs' : 'at'} {game.them.name}, {formatDay(game.start)}
            {game.line && (
              <span className="block text-muted">
                {pointsSummary(game.line)}
              </span>
            )}
          </>
        ) : (
          <>
            <strong>{clock(average)}</strong> on average
            <span className="block text-muted">Tap a game for its details</span>
          </>
        )}
      </p>
      <div className="mt-3 flex gap-2">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Ice time per game"
          aria-valuemin={1}
          aria-valuemax={games.length}
          aria-valuenow={(active ?? games.length - 1) + 1}
          aria-valuetext={
            game
              ? `${game.them.name}, ${formatDay(game.start)}: ${game.line?.toi ?? 'did not play'}`
              : `Average ${clock(average)}`
          }
          onPointerDown={pick}
          onPointerMove={pick}
          onPointerLeave={(event) =>
            event.pointerType === 'mouse' && setActive(null)
          }
          onKeyDown={step}
          className="relative flex-1 touch-pan-y"
          style={{ height: HEIGHT }}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              className="absolute inset-x-0 border-t border-line"
              style={{ bottom: y(tick) }}
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-0.5 border-b border-quiet">
            {games.map((item, index) => {
              const scored =
                item.line && item.line.goals + item.line.assists > 0;
              return (
                <div
                  key={item.id}
                  className="relative flex h-full flex-1 items-end justify-center"
                >
                  {item.line ? (
                    <div
                      className="relative w-full max-w-6 rounded-t-[3px] bg-accent"
                      style={{
                        height: y(minutes(item.line.toi)),
                        opacity: active === null || active === index ? 1 : 0.45,
                      }}
                    >
                      {scored && (
                        <span className="absolute -top-3 left-1/2 size-2 -translate-x-1/2 rounded-full bg-ink" />
                      )}
                    </div>
                  ) : (
                    <span
                      className={`mb-1 h-0.5 w-full max-w-6 ${active === index ? 'bg-ink' : 'bg-quiet'}`}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-ink"
            style={{ bottom: y(average) }}
          />
        </div>
        <div
          aria-hidden="true"
          className="relative w-10 text-[0.8125rem] text-muted tabular-nums"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute translate-y-1/2 leading-none whitespace-nowrap"
              style={{ bottom: y(tick) }}
            >
              {tick} min
            </span>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 text-[0.9375rem] text-muted">
        Dots mark games with a point. A gap is a game he missed. The dashed line
        is his average.
      </figcaption>
    </figure>
  );
}
