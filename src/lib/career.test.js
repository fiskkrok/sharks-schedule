import { expect, it } from 'vitest';
import { gamesByTeam, nextMilestones } from './career';
import { winEstimate } from './winEstimate';

it('lists the closest milestone first', () => {
  const next = nextMilestones({
    gamesPlayed: 343,
    points: 96,
    assists: 74,
    goals: 22,
  });
  expect(next.map((m) => [m.target, m.unit, m.leftLabel])).toEqual([
    [75, 'assists', '1 assist to go'],
    [25, 'goals', '3 goals to go'],
    [350, 'games', '7 games to go'],
    [100, 'points', '4 points to go'],
  ]);
});

it('moves on once a milestone is reached', () => {
  const next = nextMilestones({
    gamesPlayed: 350,
    points: 100,
    assists: 75,
    goals: 25,
  });
  expect(next.find((m) => m.key === 'gamesPlayed').target).toBe(400);
  expect(next.find((m) => m.key === 'points').target).toBe(125);
});

it('adds up NHL games per team and leaves playoffs and other leagues out', () => {
  const row = (name, gamesPlayed, gameTypeId = 2, leagueAbbrev = 'NHL') => ({
    teamName: { default: name },
    gamesPlayed,
    gameTypeId,
    leagueAbbrev,
  });
  const teams = gamesByTeam([
    row('Toronto Maple Leafs', 11),
    row('Toronto Marlies', 40, 2, 'AHL'),
    row('Toronto Maple Leafs', 61),
    row('Toronto Maple Leafs', 2, 3),
    row('San Jose Sharks', 67),
  ]);
  expect(teams.map((t) => [t.abbrev, t.games])).toEqual([
    ['TOR', 72],
    ['SJS', 67],
  ]);
});

it('estimates sensibly', () => {
  const even = { goalDifferential: 0, gamesPlayed: 36 };
  const strong = { goalDifferential: 40, gamesPlayed: 36 };
  expect(winEstimate({ us: even, them: even, home: true })).toBeCloseTo(
    0.521,
    3
  );
  expect(winEstimate({ us: even, them: even, home: true, neutral: true })).toBe(
    0.5
  );
  expect(winEstimate({ us: strong, them: even, home: false })).toBeGreaterThan(
    0.5
  );
  const a = winEstimate({ us: strong, them: even, home: true });
  const b = winEstimate({ us: even, them: strong, home: false });
  expect(a + b).toBeCloseTo(1);
  expect(winEstimate({ us: undefined, them: even, home: true })).toBeNull();
});
