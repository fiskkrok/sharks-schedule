const UPCOMING = ['FUT', 'PRE'];
const LIVE = ['LIVE', 'CRIT'];

export function stateOf(raw) {
  if (raw.gameScheduleState === 'PPD') return 'postponed';
  if (raw.gameScheduleState === 'CNCL') return 'cancelled';
  if (LIVE.includes(raw.gameState)) return 'live';
  if (UPCOMING.includes(raw.gameState)) return 'upcoming';
  return 'final';
}

export const isLive = (gameState) => LIVE.includes(gameState);

/**
 * Split a season into the runs he had with each team, oldest first. The last
 * run always belongs to the current team and stays open, even if he was just
 * traded and hasn't played for them yet.
 */
export function stints(log, currentTeam) {
  const runs = [];
  const oldestFirst = [...log].sort((a, b) =>
    a.gameDate.localeCompare(b.gameDate)
  );
  for (const { teamAbbrev, gameDate } of oldestFirst) {
    const run = runs.at(-1);
    if (run?.team === teamAbbrev) run.last = gameDate;
    else runs.push({ team: teamAbbrev, first: gameDate, last: gameDate });
  }
  if (runs.at(-1)?.team !== currentTeam) {
    runs.push({ team: currentTeam, first: null, last: null });
  }
  runs.at(-1).last = '9999-12-31';
  // The season also includes games before his debut in it.
  runs[0].first = '0000-01-01';
  // Traded, not played yet: everything after his last game for the old team.
  if (runs.at(-1).first === null) runs.at(-1).after = runs.at(-2).last;
  return runs;
}

const inStint = (date, { first, last, after }) =>
  date <= last && (after ? date > after : date >= first);

function toGame(raw, team, line) {
  const home = raw.homeTeam.abbrev === team;
  const [us, them] = home
    ? [raw.homeTeam, raw.awayTeam]
    : [raw.awayTeam, raw.homeTeam];
  const state = stateOf(raw);
  const ending = raw.gameOutcome?.lastPeriodType;

  return {
    id: raw.id,
    type: raw.gameType, // 1 preseason, 2 regular season, 3 playoffs
    start: raw.startTimeUTC,
    date: raw.gameDate, // the day in North America, for games with no time yet
    timeKnown: raw.gameScheduleState !== 'TBD',
    state,
    team,
    home,
    neutral: Boolean(raw.neutralSite),
    us: { ...pickTeam(us), score: us.score },
    them: { ...pickTeam(them), score: them.score },
    result:
      state !== 'final'
        ? null
        : us.score > them.score
          ? 'Win'
          : ending && ending !== 'REG'
            ? 'Overtime loss'
            : 'Loss',
    ending: ending === 'REG' ? null : (ending ?? null),
    venue: raw.venue?.default ?? null,
    tv: [...new Set((raw.tvBroadcasts ?? []).map((tv) => tv.network))],
    recap: raw.threeMinRecap ? `https://www.nhl.com${raw.threeMinRecap}` : null,
    page: raw.gameCenterLink
      ? `https://www.nhl.com${raw.gameCenterLink}`
      : null,
    line: line ?? null,
  };
}

const pickTeam = (team) => ({
  abbrev: team.abbrev,
  name: team.commonName?.default ?? team.abbrev,
  place: team.placeName?.default ?? '',
  logo: team.logo,
  darkLogo: team.darkLogo ?? team.logo,
});

/**
 * His season as one list of games, oldest first, following him across trades.
 * `schedules` maps team abbreviation to that team's raw games.
 */
export function buildSeason({ schedules, log, currentTeam }) {
  const lines = new Map(log.map((line) => [line.gameId, line]));
  const now = stints(log, currentTeam);

  return now
    .flatMap((run) =>
      (schedules[run.team] ?? [])
        .filter((raw) => inStint(raw.gameDate, run))
        .map((raw) => toGame(raw, run.team, lines.get(raw.id)))
    )
    .filter((game) => game.type !== 1 || game.state === 'upcoming')
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** His row in a boxscore, or null if he wasn't dressed. */
export function findLine(boxscore, playerId) {
  const sides = boxscore?.playerByGameStats;
  if (!sides) return null;
  return (
    [sides.homeTeam, sides.awayTeam]
      .flatMap((side) => [
        ...(side?.defense ?? []),
        ...(side?.forwards ?? []),
        ...(side?.goalies ?? []),
      ])
      .find((player) => player.playerId === playerId) ?? null
  );
}
