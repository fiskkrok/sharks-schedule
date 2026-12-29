import { describe, expect, it } from 'vitest';
import fixture from './fixtures/season-2025-26.json';
import { buildSeason, findLine, stateOf, stints } from './season';

// Real NHL data from 2025-26, when San Jose traded him to Washington in March.
const { log, schedules } = fixture;

describe('a season with a trade in it', () => {
  const games = buildSeason({ schedules, log, currentTeam: 'WSH' });

  it('finds both teams in order', () => {
    expect(stints(log, 'WSH').map((run) => run.team)).toEqual(['SJS', 'WSH']);
  });

  it('keeps every game he played, with the team he played it for', () => {
    const played = games.filter((game) => game.line);
    expect(played).toHaveLength(log.length);
    expect(played.filter((game) => game.team === 'SJS')).toHaveLength(43);
    expect(played.filter((game) => game.team === 'WSH')).toHaveLength(4);
    for (const game of played) expect(game.line.teamAbbrev).toBe(game.team);
  });

  it('never mixes the two schedules', () => {
    const firstForWashington = games.findIndex((game) => game.team === 'WSH');
    const after = games.slice(firstForWashington);
    expect(after.every((game) => game.team === 'WSH')).toBe(true);
    expect(new Set(games.map((game) => game.id)).size).toBe(games.length);
  });
});

describe('the day of a trade', () => {
  it('shows the new team straight away, before he has played for it', () => {
    const oldLog = log.filter((line) => line.teamAbbrev === 'SJS');
    const games = buildSeason({ schedules, log: oldLog, currentTeam: 'WSH' });
    expect(games.at(-1).team).toBe('WSH');
    expect(games.filter((g) => g.team === 'SJS' && g.line)).toHaveLength(43);
  });

  it('works for a team that takes him back', () => {
    const back = stints(
      [
        { teamAbbrev: 'TOR', gameDate: '2026-10-10' },
        { teamAbbrev: 'SJS', gameDate: '2026-11-10' },
      ],
      'TOR'
    );
    expect(back.map((run) => run.team)).toEqual(['TOR', 'SJS', 'TOR']);
  });
});

it('copes with a season he has not started', () => {
  const games = buildSeason({ schedules, log: [], currentTeam: 'WSH' });
  expect(games.length).toBeGreaterThan(80);
  expect(games.every((game) => game.line === null)).toBe(true);
});

it('reads game states', () => {
  const state = (gameState, gameScheduleState = 'OK') =>
    stateOf({ gameState, gameScheduleState });
  expect(state('FUT')).toBe('upcoming');
  expect(state('CRIT')).toBe('live');
  expect(state('OFF')).toBe('final');
  expect(state('FUT', 'PPD')).toBe('postponed');
});

it('finds a player on either side of a boxscore', () => {
  const box = {
    playerByGameStats: {
      homeTeam: { forwards: [], defense: [{ playerId: 1 }], goalies: [] },
      awayTeam: { forwards: [{ playerId: 2 }], defense: [], goalies: [] },
    },
  };
  expect(findLine(box, 1)).toEqual({ playerId: 1 });
  expect(findLine(box, 2)).toEqual({ playerId: 2 });
  expect(findLine(box, 3)).toBeNull();
  expect(findLine({}, 1)).toBeNull();
});
