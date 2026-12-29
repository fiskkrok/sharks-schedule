import { expect, it } from 'vitest';
import { collect, totals } from '../blocks';

const line = (playerId, blockedShots) => ({ playerId, blockedShots });
const MINUTE = 60_000;

function fakeNhl(count) {
  const nhl = { team: 'WSH', count, boxscores: 0, down: false };
  nhl.api = {
    player: async () => ({ currentTeamAbbrev: nhl.team }),
    schedule: async () => ({
      currentSeason: 20262027,
      games: [
        { id: 900, gameType: 1, gameState: 'FINAL' }, // preseason
        ...Array.from({ length: nhl.count }, (_, i) => ({
          id: i + 1,
          gameType: 2,
          gameState: 'OFF',
        })),
        { id: 901, gameType: 2, gameState: 'FUT' },
      ],
    }),
    boxscore: async (id) => {
      if (nhl.down) throw new Error('429');
      nhl.boxscores += 1;
      const ours = { forwards: [line(1, 0)], defense: [line(8, 2)] };
      const theirs = { forwards: [], defense: [line(7, 9)] };
      const home = id % 2 === 0;
      return {
        homeTeam: { abbrev: home ? nhl.team : 'NYI' },
        playerByGameStats: {
          homeTeam: home ? ours : theirs,
          awayTeam: home ? theirs : ours,
        },
      };
    },
  };
  return nhl;
}

const run = async (nhl, state, from, minutes) => {
  for (let i = from; i < from + minutes; i += 1) {
    state = await collect(nhl.api, state, i * MINUTE);
  }
  return state;
};

it('gathers a season a few games at a time, and only our side', async () => {
  const nhl = fakeNhl(10);
  let state = await run(nhl, undefined, 1, 1);
  expect(totals(state)).toMatchObject({ games: 4, of: 10 });
  state = await run(nhl, state, 2, 5);
  expect(totals(state)).toEqual({
    team: 'WSH',
    games: 10,
    of: 10,
    blocks: { 8: 20 },
  });
});

it('reads every boxscore once, however long it runs', async () => {
  const nhl = fakeNhl(10);
  let state = await run(nhl, undefined, 1, 200);
  expect(nhl.boxscores).toBe(10);
  nhl.count = 11;
  state = await run(nhl, state, 201, 60);
  expect(nhl.boxscores).toBe(11);
  expect(totals(state).blocks).toEqual({ 8: 22 });
});

it('carries on where it was after the NHL says no', async () => {
  const nhl = fakeNhl(6);
  let state = await run(nhl, undefined, 1, 1);
  nhl.down = true;
  state = await run(nhl, state, 2, 3);
  expect(totals(state).games).toBe(4);
  nhl.down = false;
  state = await run(nhl, state, 5, 1);
  expect(totals(state).games).toBe(6);
});

it('starts over for a new team, and says nothing before it has counted', async () => {
  expect(totals(undefined)).toBeNull();
  const nhl = fakeNhl(3);
  let state = await run(nhl, undefined, 1, 1);
  nhl.team = 'SJS';
  state = await run(nhl, state, 40, 1);
  expect(totals(state)).toMatchObject({ team: 'SJS', games: 3 });
});
