import { teamAbbreviation } from './teams';

const STEPS = { gamesPlayed: 50, points: 25, assists: 25, goals: 25 };

/** Next round number in each career total, closest to done first. */
export function nextMilestones(totals) {
  return Object.entries(STEPS)
    .map(([key, step]) => {
      const now = totals[key] ?? 0;
      const target = (Math.floor(now / step) + 1) * step;
      const left = target - now;
      return { key, target, left, progress: 1 - left / step };
    })
    .sort((a, b) => b.progress - a.progress);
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
        abbrev: teamAbbreviation(name),
        games: row.gamesPlayed,
      });
  }
  return runs;
}
