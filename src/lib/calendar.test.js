import { describe, expect, it } from 'vitest';
import { calendar } from '../../api/calendar';
import { nhl } from '../../api/nhl';
import { toCalendar } from './calendar';
import fixture from './fixtures/season-2025-26.json';
import { startsBefore } from './format';
import { buildSeason } from './season';
import { translate } from './translate';

const SE = 'Europe/Stockholm';
const games = buildSeason({ ...fixture, currentTeam: 'WSH' });
const make = (options) =>
  toCalendar({
    name: 'Timothy Liljegren',
    games,
    text: translate('en'),
    ...options,
  });
const unfold = (ics) => ics.replace(/\r\n /g, '');
const count = (ics) => ics.split('BEGIN:VEVENT').length - 1;

describe('the calendar feed', () => {
  it('has every game, from both teams in a trade season', () => {
    const ics = unfold(make());
    expect(count(ics)).toBe(games.length);
    expect(ics).toMatch(/SUMMARY:Sharks (at|vs) /);
    expect(ics).toMatch(/SUMMARY:Capitals (at|vs) /);
  });

  it('keeps only early games when asked, in the right time zone', () => {
    const early = games.filter((game) => startsBefore(game.start, 23, SE));
    expect(early.length).toBeGreaterThan(0);
    expect(early.length).toBeLessThan(games.length);
    expect(count(make({ before: 23, timeZone: SE }))).toBe(early.length);
  });

  it('never gives away a score', () => {
    expect(unfold(make())).not.toMatch(/SUMMARY:.*\d/);
  });

  it('keeps lines within the 75 bytes calendars accept', () => {
    const [game] = games;
    const venue = 'Å'.repeat(120);
    const lines = make({ games: [{ ...game, venue }] }).split('\r\n');
    const size = (line) => new TextEncoder().encode(line).length;
    expect(Math.max(...lines.map(size))).toBeLessThanOrEqual(75);
    expect(unfold(lines.join('\r\n'))).toContain(`LOCATION:${venue}`);
  });

  it('marks postponed games and gives undecided times a whole day', () => {
    const [game] = games;
    const ics = make({
      games: [
        { ...game, state: 'postponed' },
        { ...game, timeKnown: false, date: '2026-04-20' },
      ],
    });
    expect(ics).toContain('SUMMARY:Postponed: ');
    expect(ics).toContain('STATUS:CANCELLED');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260420');
  });
});

describe('the calendar endpoint', () => {
  const api = {
    player: async () => ({
      currentTeamAbbrev: 'WSH',
      firstName: { default: 'Timothy' },
      lastName: { default: 'Liljegren' },
    }),
    schedule: async (team) => ({
      currentSeason: 20252026,
      games: fixture.schedules[team],
    }),
    gameLog: async (id, season, type) => ({
      gameLog: type === 2 ? fixture.log : [],
    }),
  };
  const ask = (query, client = api) =>
    calendar(new URLSearchParams(query), client);

  it('answers with a calendar', async () => {
    const { status, headers, body } = await ask('');
    expect(status).toBeUndefined();
    expect(headers['Content-Type']).toContain('text/calendar');
    expect(count(body)).toBe(games.length);
  });

  it('answers in Swedish when asked', async () => {
    const { body } = await ask('lang=sv');
    expect(unfold(body)).toMatch(/SUMMARY:\S.* – /);
    expect(unfold(body)).not.toMatch(/SUMMARY:.* (at|vs) /);
  });

  it('refuses nonsense', async () => {
    expect((await ask('before=late')).status).toBe(400);
    expect((await ask('before=23&tz=Mars/Olympus')).status).toBe(400);
  });

  it('sends an error, not an empty calendar, when the NHL is down', async () => {
    const down = { ...api, player: () => Promise.reject(new Error('down')) };
    expect((await ask('', down)).status).toBe(503);
  });

  it('is empty when he has no team', async () => {
    const free = {
      ...api,
      player: async () => ({
        ...(await api.player()),
        currentTeamAbbrev: null,
      }),
    };
    expect(count((await ask('', free)).body)).toBe(0);
  });
});

it('only forwards the NHL paths the app uses', async () => {
  for (const path of [undefined, '', '../secret', 'player/8480043/landing/x']) {
    expect((await nhl(path)).status).toBe(404);
  }
});
