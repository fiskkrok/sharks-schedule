import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { isLive } from '../lib/season';

const POLL_MS = 60_000; // the proxy caches for a minute, so faster is pointless
const LONGEST_GAME_MS = 6 * 60 * 60 * 1000;

const mayBeLive = (game, now) => {
  const elapsed = now - new Date(game.start);
  return (
    game.state === 'live' ||
    (game.state === 'upcoming' && elapsed >= 0 && elapsed < LONGEST_GAME_MS)
  );
};

/**
 * The game being played right now with its boxscore, or null. The schedule is
 * cached and lags behind, so a game past its start time is checked directly.
 */
export function useLiveGame(games, now, onFinished) {
  const game = games.find((candidate) => mayBeLive(candidate, now)) ?? null;
  const id = game?.id ?? null;
  const [boxscore, setBoxscore] = useState(null);

  useEffect(() => {
    if (!id) return undefined;
    let stale = false;
    let timer;
    const poll = async () => {
      let next = POLL_MS;
      try {
        const box = document.hidden ? null : await api.boxscore(id);
        if (stale) return;
        if (box) {
          setBoxscore(box);
          if (['OFF', 'FINAL'].includes(box.gameState)) {
            onFinished();
            next = POLL_MS * 5; // schedule may take a while to catch up
          }
        }
      } catch {
        // Keep the last score on screen and try again next round.
      }
      if (!stale) timer = setTimeout(poll, next);
    };
    poll();
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [id, onFinished]);

  if (!game || boxscore?.id !== id || !isLive(boxscore.gameState)) return null;
  return { game, boxscore };
}
