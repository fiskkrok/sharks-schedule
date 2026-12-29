const TIMEOUT_MS = 12_000;

/**
 * NHL client. `base` is this site's proxy in the browser and the NHL itself on
 * the server, so both share every line of the season logic.
 */
export function createApi(base) {
  const get = async (path) => {
    const response = await fetch(`${base}/${path}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return response.json();
  };
  // One retry, for the odd dropped request.
  const getJson = (path) => get(path).catch(() => get(path));

  return {
    player: (id) => getJson(`player/${id}/landing`),
    gameLog: (id, season, type) =>
      getJson(`player/${id}/game-log/${season}/${type}`),
    // "now" lets the NHL decide which season is current, so there is no
    // date arithmetic here to get wrong every summer.
    schedule: (team, season = 'now') =>
      getJson(`club-schedule-season/${team}/${season}`),
    standings: () => getJson('standings/now'),
    clubStats: (team, season) => getJson(`club-stats/${team}/${season}/2`),
    edge: (id, season) => getJson(`edge/skater-detail/${id}/${season}/2`),
    boxscore: (gameId) => getJson(`gamecenter/${gameId}/boxscore`),
    // Only the alerts worker uses these two.
    playByPlay: (gameId) => getJson(`gamecenter/${gameId}/play-by-play`),
    rightRail: (gameId) => getJson(`gamecenter/${gameId}/right-rail`),
  };
}
