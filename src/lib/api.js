const TIMEOUT_MS = 12_000;
const PAUSE_MS = 1500;

/** Reads JSON below `base`. Tries once more after a pause if it's down. */
export const readFrom = (base) => async (path) => {
  const attempt = async () => {
    const response = await fetch(`${base}/${path}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return response.json();
    const error = new Error(`${path} answered ${response.status}`);
    error.status = response.status;
    throw error;
  };
  try {
    return await attempt();
  } catch (error) {
    if (error.status === 404) throw error;
    // The NHL limits how often it may be asked, so never retry at once.
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    return attempt();
  }
};

/**
 * NHL client. `read` gets the JSON for a path: through this site's proxy in
 * the browser, straight from the NHL on a server. Both share all other code.
 */
export const createApi = (read) => ({
  player: (id) => read(`player/${id}/landing`),
  gameLog: (id, season, type) =>
    read(`player/${id}/game-log/${season}/${type}`),
  // "now" lets the NHL decide which season is current, so there is no
  // date arithmetic here to get wrong every summer.
  schedule: (team, season = 'now') =>
    read(`club-schedule-season/${team}/${season}`),
  standings: () => read('standings/now'),
  clubStats: (team, season) => read(`club-stats/${team}/${season}/2`),
  edge: (id, season) => read(`edge/skater-detail/${id}/${season}/2`),
  boxscore: (gameId) => read(`gamecenter/${gameId}/boxscore`),
  // Only the alerts worker uses these two.
  playByPlay: (gameId) => read(`gamecenter/${gameId}/play-by-play`),
  rightRail: (gameId) => read(`gamecenter/${gameId}/right-rail`),
});
