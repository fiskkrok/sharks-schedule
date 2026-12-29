import { api } from './api';
import { buildSeason, findLine, stints } from './season';

const REGULAR = 2;
const PLAYOFFS = 3;
const RECENT_MS = 3 * 24 * 60 * 60 * 1000;

const loadLog = async (id, season) => {
  // A season he hasn't played in yet answers with an error, not an empty list.
  const logs = await Promise.all(
    [REGULAR, PLAYOFFS].map((type) =>
      api.gameLog(id, season, type).catch(() => null)
    )
  );
  return logs.flatMap((log) => log?.gameLog ?? []);
};

/**
 * The game log trails the final whistle by a few hours. For a recent game with
 * no line, the boxscore settles whether he sat out or the log is just late.
 */
const settleRecentGames = (games, playerId, now = Date.now()) =>
  Promise.all(
    games.map(async (game) => {
      if (game.state !== 'final') return game;
      if (game.line) return { ...game, played: 'yes' };
      if (now - new Date(game.start) > RECENT_MS) {
        return { ...game, played: 'no' };
      }
      try {
        const line = findLine(await api.boxscore(game.id), playerId);
        return { ...game, line, played: line ? 'yes' : 'no' };
      } catch {
        return { ...game, played: 'unknown' };
      }
    })
  );

/** Everything the app shows, starting from nothing but a player id. */
export async function loadPlayer(id) {
  const player = await api.player(id);
  const team = player.currentTeamAbbrev ?? null;
  if (!team) {
    return { player, team, seasonId: null, games: [], log: [], standings: {} };
  }

  const [schedule, table] = await Promise.all([
    api.schedule(team),
    api.standings().catch(() => null), // only the win estimate needs it
  ]);
  const seasonId = schedule.currentSeason;
  const log = await loadLog(id, seasonId);

  const formerTeams = new Set(stints(log, team).map((run) => run.team));
  formerTeams.delete(team);
  const schedules = { [team]: schedule.games };
  await Promise.all(
    [...formerTeams].map(async (abbrev) => {
      schedules[abbrev] = (await api.schedule(abbrev, seasonId)).games;
    })
  );

  const games = await settleRecentGames(
    buildSeason({ schedules, log, currentTeam: team }),
    id
  );
  const standings = Object.fromEntries(
    (table?.standings ?? []).map((row) => [row.teamAbbrev.default, row])
  );
  return { player, team, seasonId, games, log, standings };
}
