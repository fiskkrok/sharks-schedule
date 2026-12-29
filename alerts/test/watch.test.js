import { describe, expect, it } from 'vitest';
import { PLAYER_ID } from '../../src/config';
import { plan, write } from '../messages';
import { look } from '../watch';

const MINUTE = 60_000;
const START = new Date('2026-12-30T21:00:00Z').getTime(); // 22:00 in Sweden
const at = (minutes) => START + minutes * MINUTE;
const HIM = { teamId: 15, playerId: PLAYER_ID };
const MATE = { teamId: 15, playerId: 1 };

/** An NHL we can move forward by changing what it says. */
function fakeNhl() {
  const nhl = {
    team: 'WSH',
    calls: 0,
    play: {
      id: 7,
      startTimeUTC: new Date(START).toISOString(),
      gameState: 'FUT',
      gameScheduleState: 'OK',
      homeTeam: {
        id: 2,
        abbrev: 'NYI',
        commonName: { default: 'Islanders' },
        placeName: { default: 'New York' },
      },
      awayTeam: {
        id: 15,
        abbrev: 'WSH',
        commonName: { default: 'Capitals' },
        placeName: { default: 'Washington' },
      },
      rosterSpots: [],
      plays: [],
    },
    scratches: [],
    box: null,
  };
  const count = (value) => {
    nhl.calls += 1;
    return structuredClone(value);
  };
  nhl.api = {
    player: async () =>
      count({
        currentTeamAbbrev: nhl.team,
        fullTeamName: { default: `Team ${nhl.team}` },
      }),
    schedule: async () => count({ games: [{ ...nhl.play }] }),
    playByPlay: async () => count(nhl.play),
    rightRail: async () =>
      count({
        gameInfo: {
          awayTeam: { scratches: nhl.scratches },
          homeTeam: { scratches: [] },
        },
      }),
    boxscore: async () => count(nhl.box),
  };
  return nhl;
}

const goal = (eventId, details, score, period = 2) => ({
  eventId,
  typeDescKey: 'goal',
  timeInPeriod: '12:41',
  periodDescriptor: { number: period, periodType: 'REG' },
  details: { awayScore: score[0], homeScore: score[1], ...details },
});

/** Runs a look per step and gathers what it reports. */
async function follow(nhl, steps, state) {
  const seen = [];
  for (const [minutes, change] of steps) {
    change?.(nhl);
    const result = await look(nhl.api, state, at(minutes));
    state = result.state;
    seen.push(...result.events);
  }
  return { seen, state };
}

describe('a game night', () => {
  it('reports lineup, points and result once each', async () => {
    const { seen, state } = await follow(fakeNhl(), [
      [-600],
      [-300],
      [-70],
      [-60],
      [-40, (n) => (n.play.rosterSpots = [HIM, MATE])],
      [-39],
      [5, (n) => (n.play.gameState = 'LIVE')],
      [
        50,
        (n) =>
          n.play.plays.push(
            goal(1, { scoringPlayerId: 1, assist2PlayerId: PLAYER_ID }, [1, 0])
          ),
      ],
      [51],
      [90, (n) => n.play.plays.push(goal(2, { scoringPlayerId: 99 }, [1, 1]))],
      [
        100,
        (n) =>
          n.play.plays.push(goal(3, { scoringPlayerId: PLAYER_ID }, [2, 1], 3)),
      ],
      [
        150,
        (n) => {
          n.play.gameState = 'FINAL';
          n.box = {
            homeTeam: { score: 1 },
            awayTeam: { score: 2 },
            gameOutcome: { lastPeriodType: 'REG' },
            playerByGameStats: {
              awayTeam: {
                defense: [
                  {
                    playerId: PLAYER_ID,
                    goals: 1,
                    assists: 1,
                    toi: '18:02',
                    blockedShots: 3,
                  },
                ],
              },
              homeTeam: {},
            },
          };
        },
      ],
      [151],
      [200],
    ]);
    expect(
      seen.map((event) => [event.type, event.role ?? event.playing])
    ).toEqual([
      ['lineup', true],
      ['points', 'assist'],
      ['points', 'goal'],
      ['final', undefined],
    ]);
    expect(seen[1].score).toEqual([1, 0]);
    expect(seen[3].score).toEqual([2, 1]);
    expect(state.game).toBeUndefined();
    expect(state.done).toBe(7);
  });

  it('says so when he is scratched', async () => {
    const { seen } = await follow(fakeNhl(), [
      [-70],
      [-50, (n) => (n.scratches = [{ id: PLAYER_ID }])],
      [-49],
    ]);
    expect(seen.map(({ type, playing }) => [type, playing])).toEqual([
      ['lineup', false],
    ]);
  });

  it('does not take a squad list for a lineup', async () => {
    const squad = Array.from({ length: 23 }, (_, i) => ({
      teamId: 15,
      playerId: i ? i : PLAYER_ID,
    }));
    const { seen } = await follow(fakeNhl(), [
      [-70],
      [-60, (n) => (n.play.rosterSpots = squad)],
    ]);
    expect(seen).toEqual([]);
  });

  it('does not repeat old goals to someone who joins halfway', async () => {
    const { seen } = await follow(fakeNhl(), [
      [
        60,
        (n) => {
          n.play.gameState = 'LIVE';
          n.play.rosterSpots = [HIM];
          n.play.plays = [goal(1, { scoringPlayerId: PLAYER_ID }, [1, 0])];
        },
      ],
      [61],
    ]);
    expect(seen.map(({ type }) => type)).toEqual(['lineup']);
  });

  it('leaves the NHL alone between games', async () => {
    const nhl = fakeNhl();
    const steps = Array.from({ length: 60 }, (_, i) => [-1440 + i]);
    await follow(nhl, steps);
    expect(nhl.calls).toBeLessThanOrEqual(6);
  });

  it('lets go of a postponed game', async () => {
    const { seen, state } = await follow(fakeNhl(), [
      [-70],
      [-60, (n) => (n.play.gameScheduleState = 'PPD')],
    ]);
    expect(seen).toEqual([]);
    expect(state.game).toBeUndefined();
  });
});

describe('a trade', () => {
  it('is reported once it has been confirmed', async () => {
    const { seen } = await follow(fakeNhl(), [
      [-3000],
      [-2960, (n) => (n.team = 'SJS')],
      [-2950],
      [-2900],
    ]);
    expect(seen).toEqual([{ type: 'team', name: 'Team SJS' }]);
  });

  it('ignores one odd answer', async () => {
    const { seen } = await follow(fakeNhl(), [
      [-3000],
      [-2960, (n) => (n.team = null)],
      [-2950, (n) => (n.team = 'WSH')],
      [-2900],
    ]);
    expect(seen).toEqual([]);
  });
});

describe('who gets what', () => {
  const game = {
    id: 7,
    start: new Date(START).toISOString(),
    home: false,
    neutral: false,
    us: { name: 'Capitals', place: 'Washington' },
    them: { name: 'Islanders', place: 'New York' },
  };
  const line = { goals: 0, assists: 1, toi: '15:50', blockedShots: 1 };
  const final = { type: 'final', game, score: [4, 2], ending: 'REG', line };
  const assist = {
    type: 'points',
    role: 'assist',
    key: '1:assist',
    game,
    score: [1, 0],
    time: '12:41',
    period: { number: 2, periodType: 'REG' },
  };
  const anthony = {
    id: 'sub:1',
    language: 'sv',
    timeZone: 'Europe/Stockholm',
    quiet: true,
    alerts: { lineup: true, points: true, final: true, team: true },
  };
  const evening = at(30);
  const night = at(150); // 00:30
  const morning = at(9 * 60 + 5); // 07:05

  it('writes in their language', () => {
    expect(write(assist, anthony)).toMatchObject({
      title: 'Assist av Timothy!',
      body: 'Capitals 1–0 Islanders, 2:a perioden, 12:41.',
    });
    expect(write(final, { ...anthony, language: 'en' })).toMatchObject({
      title: 'Capitals beat Islanders 4–2',
      body: 'Timothy: 1 assist, 15:50 on the ice, 1 block.',
    });
    expect(
      write({ type: 'lineup', playing: true, game }, anthony)
    ).toMatchObject({
      title: 'Timothy spelar',
      body: 'Capitals borta mot New York Islanders, 22:00.',
    });
  });

  it('sends at once in the evening, and only what they chose', () => {
    const noPoints = {
      ...anthony,
      id: 'sub:2',
      alerts: { ...anthony.alerts, points: false },
    };
    const { messages } = plan([assist], [anthony, noPoints], evening);
    expect(messages.map(({ to }) => to)).toEqual(['sub:1']);
  });

  it('keeps quiet at night and sums up in the morning, once', () => {
    const first = plan([assist, final], [anthony], night);
    expect(first.messages).toEqual([]);
    const [waiting] = first.changed;
    expect(plan([], [waiting], night + 60 * MINUTE).messages).toEqual([]);
    const second = plan([], [waiting], morning);
    expect(second.messages.map(({ message }) => message.title)).toEqual([
      'Capitals vann mot Islanders med 4–2',
    ]);
    expect(plan([], second.changed, morning + MINUTE).messages).toEqual([]);
  });

  it('leaves the score out in the morning for those who turned results off', () => {
    const noResults = {
      ...anthony,
      alerts: { ...anthony.alerts, final: false },
    };
    const [waiting] = plan([final], [noResults], night).changed;
    const [{ message }] = plan([], [waiting], morning).messages;
    expect(`${message.title} ${message.body}`).not.toMatch(/4–2|vann/);
    expect(message.body).toContain('1 assist');
  });

  it('wakes those who asked for it', () => {
    const { messages } = plan([assist], [{ ...anthony, quiet: false }], night);
    expect(messages).toHaveLength(1);
  });
});
