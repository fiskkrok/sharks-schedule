import { API_BASE } from '../config';

const TIMEOUT_MS = 12_000;

async function get(path) {
  const response = await fetch(`${API_BASE}/${path}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
}

// One retry: the proxy occasionally drops a request.
const getJson = (path) => get(path).catch(() => get(path));

export const api = {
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
};
