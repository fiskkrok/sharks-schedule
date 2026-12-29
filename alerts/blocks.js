import { PLAYER_ID } from '../src/config';

const MINUTE = 60_000;
const AT_ONCE = 4; // a new season's worth of games is gathered over minutes
const REGULAR = 2;

const isDone = ({ gameType, gameState }) =>
  gameType === REGULAR && ['OFF', 'FINAL'].includes(gameState);

/**
 * Keeps count of blocked shots per player, which the NHL's season totals leave
 * out. Each finished boxscore is read once and never again.
 */
export async function collect(api, before, now) {
  const state = structuredClone(before ?? { games: {}, todo: [], checkAt: 0 });

  if (state.todo.length === 0) {
    if (now < state.checkAt) return state;
    const team = (await api.player(PLAYER_ID)).currentTeamAbbrev ?? null;
    state.checkAt = now + 30 * MINUTE;
    if (!team) return state;
    const { currentSeason: season, games } = await api.schedule(team);
    if (team !== state.team || season !== state.season) {
      Object.assign(state, { team, season, games: {} });
    }
    const done = games.filter(isDone).map(({ id }) => id);
    state.of = done.length;
    state.todo = done.filter((id) => !(id in state.games));
  }

  for (const id of state.todo.slice(0, AT_ONCE)) {
    try {
      const { homeTeam, playerByGameStats } = await api.boxscore(id);
      const side = homeTeam.abbrev === state.team ? 'homeTeam' : 'awayTeam';
      const { forwards, defense } = playerByGameStats[side];
      state.games[id] = Object.fromEntries(
        [...forwards, ...defense]
          .filter(({ blockedShots }) => blockedShots > 0)
          .map(({ playerId, blockedShots }) => [playerId, blockedShots])
      );
      state.todo = state.todo.filter((other) => other !== id);
    } catch {
      break; // the NHL wants a break: carry on from here in a minute
    }
  }
  return state;
}

/** What the app shows, or null before the first game has been counted. */
export function totals(state) {
  const games = Object.values(state?.games ?? {});
  if (games.length === 0) return null;
  const blocks = {};
  for (const game of games) {
    for (const [player, count] of Object.entries(game)) {
      blocks[player] = (blocks[player] ?? 0) + count;
    }
  }
  return { team: state.team, games: games.length, of: state.of, blocks };
}
