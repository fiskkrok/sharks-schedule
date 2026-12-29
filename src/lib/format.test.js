import { describe, expect, it } from 'vitest';
import {
  clock,
  countdown,
  formatTime,
  ordinal,
  signed,
  spokenDay,
  startsBefore,
} from './format';

const SE = 'Europe/Stockholm';
const now = new Date('2026-12-29T17:00:00Z'); // Tuesday 18:00 in Sweden

it('prints midnight as 00:00', () => {
  expect(formatTime('2026-12-29T23:00:00Z', SE)).toBe('00:00');
});

describe('spokenDay', () => {
  it.each([
    ['2026-12-29T18:00:00Z', 'Tonight'], // Tue 19:00
    ['2026-12-30T00:00:00Z', 'Tonight'], // Wed 01:00
    ['2026-12-30T21:00:00Z', 'Tomorrow'], // Wed 22:00
    ['2026-12-31T00:00:00Z', 'Overnight to Thursday'], // Thu 01:00
    ['2027-01-02T18:00:00Z', 'Saturday'],
    ['2027-01-15T18:00:00Z', 'Fri 15 Jan'],
  ])('%s is %s', (iso, expected) => {
    expect(spokenDay(iso, now, SE)).toBe(expected);
  });
});

it('counts down', () => {
  expect(countdown('2026-12-29T17:20:00Z', now)).toBe('In 20 min');
  expect(countdown('2026-12-29T22:05:00Z', now)).toBe('In 5 h 5 min');
  expect(countdown('2026-12-30T21:00:00Z', now)).toBe('In 1 day 4 h');
});

it('formats numbers', () => {
  expect(signed(4)).toBe('+4');
  expect(signed(-25)).toBe('−25');
  expect(signed(0)).toBe('0');
  expect([1, 2, 3, 11, 17, 22].map(ordinal)).toEqual([
    '1st',
    '2nd',
    '3rd',
    '11th',
    '17th',
    '22nd',
  ]);
  expect(clock(16.995)).toBe('17:00');
});

it('knows which games are early enough', () => {
  const early = (iso) => startsBefore(iso, 23, SE);
  expect(early('2026-12-30T21:00:00Z')).toBe(true); // 22:00
  expect(early('2026-12-30T21:59:00Z')).toBe(true); // 22:59
  expect(early('2026-12-30T22:00:00Z')).toBe(false); // 23:00
  expect(early('2026-12-31T00:00:00Z')).toBe(false); // 01:00
});
