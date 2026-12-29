const STEPS = [
  { key: 'gamesPlayed', one: 'game', many: 'games', step: 50 },
  { key: 'points', one: 'point', many: 'points', step: 25 },
  { key: 'assists', one: 'assist', many: 'assists', step: 25 },
  { key: 'goals', one: 'goal', many: 'goals', step: 25 },
];

/** Next round number in each career total, closest to done first. */
export function nextMilestones(totals) {
  return STEPS.map(({ key, one, many, step }) => {
    const now = totals[key] ?? 0;
    const target = (Math.floor(now / step) + 1) * step;
    const left = target - now;
    return {
      key,
      now,
      target,
      left,
      unit: many,
      leftLabel: `${left} ${left === 1 ? one : many} to go`,
      progress: 1 - left / step,
    };
  }).sort((a, b) => b.progress - a.progress);
}

const seasonLabel = (season) => {
  const text = String(season);
  return `${text.slice(0, 4)}–${text.slice(6)}`;
};

const toRow = (row) => ({
  id: `${row.season}-${row.gameTypeId}-${row.sequence}-${row.teamName.default}`,
  season: seasonLabel(row.season),
  team: row.teamCommonName?.default ?? row.teamName.default,
  fullTeam: row.teamName.default,
  league: row.leagueAbbrev,
  playoffs: row.gameTypeId === 3,
  games: row.gamesPlayed,
  goals: row.goals ?? 0,
  assists: row.assists ?? 0,
  points: row.points ?? 0,
  plusMinus: row.plusMinus,
  toi: row.avgToi,
});

/** Newest first, split into NHL seasons and everything else. */
export function careerRows(seasonTotals) {
  const rows = [...seasonTotals].reverse().map(toRow);
  return {
    nhl: rows.filter((row) => row.league === 'NHL'),
    other: rows.filter((row) => row.league !== 'NHL'),
  };
}

// The API names teams in season totals but gives no abbreviation there.
const ABBREVIATIONS = {
  'Anaheim Ducks': 'ANA',
  'Boston Bruins': 'BOS',
  'Buffalo Sabres': 'BUF',
  'Calgary Flames': 'CGY',
  'Carolina Hurricanes': 'CAR',
  'Chicago Blackhawks': 'CHI',
  'Colorado Avalanche': 'COL',
  'Columbus Blue Jackets': 'CBJ',
  'Dallas Stars': 'DAL',
  'Detroit Red Wings': 'DET',
  'Edmonton Oilers': 'EDM',
  'Florida Panthers': 'FLA',
  'Los Angeles Kings': 'LAK',
  'Minnesota Wild': 'MIN',
  'Montréal Canadiens': 'MTL',
  'Nashville Predators': 'NSH',
  'New Jersey Devils': 'NJD',
  'New York Islanders': 'NYI',
  'New York Rangers': 'NYR',
  'Ottawa Senators': 'OTT',
  'Philadelphia Flyers': 'PHI',
  'Pittsburgh Penguins': 'PIT',
  'San Jose Sharks': 'SJS',
  'Seattle Kraken': 'SEA',
  'St. Louis Blues': 'STL',
  'Tampa Bay Lightning': 'TBL',
  'Toronto Maple Leafs': 'TOR',
  'Utah Mammoth': 'UTA',
  'Vancouver Canucks': 'VAN',
  'Vegas Golden Knights': 'VGK',
  'Washington Capitals': 'WSH',
  'Winnipeg Jets': 'WPG',
};

/** NHL regular-season games per team, in the order he joined them. */
export function gamesByTeam(seasonTotals) {
  const runs = [];
  for (const row of seasonTotals) {
    if (row.leagueAbbrev !== 'NHL' || row.gameTypeId !== 2) continue;
    const name = row.teamName.default;
    if (runs.at(-1)?.name === name) runs.at(-1).games += row.gamesPlayed;
    else
      runs.push({
        name,
        short: row.teamCommonName?.default ?? name,
        abbrev: ABBREVIATIONS[name] ?? null,
        games: row.gamesPlayed,
      });
  }
  return runs;
}
