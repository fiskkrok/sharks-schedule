import { createApi } from '../src/lib/api';
import { NHL } from './nhl';

const AT_ONCE = 10;
const REGULAR = 2;

// A finished boxscore never changes, so each one is only read once for as long
// as Azure keeps this function warm.
const finished = new Map();

async function blocksIn(api, id, team) {
  if (!finished.has(id)) {
    const box = await api.boxscore(id);
    const ours =
      box.homeTeam.abbrev === team
        ? box.playerByGameStats.homeTeam
        : box.playerByGameStats.awayTeam;
    finished.set(
      id,
      [...ours.forwards, ...ours.defense].map((player) => [
        player.playerId,
        player.blockedShots ?? 0,
      ])
    );
  }
  return finished.get(id);
}

/**
 * Blocked shots per player this season. The NHL's season totals leave them
 * out, so they are added up from every game the team has played.
 */
export async function blocks(team, api = createApi(NHL)) {
  if (!/^[A-Z]{3}$/.test(team ?? '')) {
    return { status: 404, jsonBody: { error: 'Unknown team' } };
  }
  try {
    const { games } = await api.schedule(team);
    const ids = games
      .filter((game) => game.gameType === REGULAR)
      .filter((game) => ['OFF', 'FINAL'].includes(game.gameState))
      .map((game) => game.id);

    const totals = {};
    for (let i = 0; i < ids.length; i += AT_ONCE) {
      const batch = ids.slice(i, i + AT_ONCE);
      const lines = await Promise.all(
        batch.map((id) => blocksIn(api, id, team))
      );
      for (const [player, count] of lines.flat()) {
        totals[player] = (totals[player] ?? 0) + count;
      }
    }
    return {
      jsonBody: { games: ids.length, blocks: totals },
      headers: { 'Cache-Control': 'public, max-age=3600' },
    };
  } catch {
    return { status: 502, jsonBody: { error: 'The NHL is not answering' } };
  }
}
