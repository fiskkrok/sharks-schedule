import { buildSeason, findLine, stints } from './season';

const REGULAR = 2;
const PLAYOFFS = 3;
const RECENT_MS = 3 * 24 * 60 * 60 * 1000;

const loadLog = async (api, id, season, types) => {
  // A season he hasn't played in yet answers with an error, not an empty list.
  const logs = await Promise.all(
    types.map((type) => api.gameLog(id, season, type).catch(() => null))
  );
  return logs.flatMap((log) => log?.gameLog ?? []);
};

/**
 * The game log trails the final whistle by a few hours. For a recent game with
 * no line, the boxscore settles whether he sat out or the log is just late.
 */
const settleRecentGames = (api, games, playerId, now = Date.now()) =>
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

/** Who he is, who he plays for and every game this season. */
export async function loadGames(api, id) {
  const player = await api.player(id);
  const team = player.currentTeamAbbrev ?? null;
  if (!team) return { player, team, seasonId: null, games: [] };

  const schedule = await api.schedule(team);
  const seasonId = schedule.currentSeason;
  const inPlayoffs = schedule.games.some((game) => game.gameType === PLAYOFFS);
  const log = await loadLog(
    api,
    id,
    seasonId,
    inPlayoffs ? [REGULAR, PLAYOFFS] : [REGULAR]
  );

  const formerTeams = new Set(stints(log, team).map((run) => run.team));
  formerTeams.delete(team);
  const schedules = { [team]: schedule.games };
  await Promise.all(
    [...formerTeams].map(async (abbrev) => {
      schedules[abbrev] = (await api.schedule(abbrev, seasonId)).games;
    })
  );
  return {
    player,
    team,
    seasonId,
    games: buildSeason({ schedules, log, currentTeam: team }),
  };
}

/** Everything the app shows, starting from nothing but a player id. */
export async function loadPlayer(api, id) {
  const [season, table] = await Promise.all([
    loadGames(api, id),
    api.standings().catch(() => null), // only the win estimate needs it
  ]);
  return {
    ...season,
    games: await settleRecentGames(api, season.games, id),
    standings: Object.fromEntries(
      (table?.standings ?? []).map((row) => [row.teamAbbrev.default, row])
    ),
  };
}
