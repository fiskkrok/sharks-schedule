import { describe, expect, it } from 'vitest';
import { clock, signed, startsBefore } from './format';
import { translate } from './translate';

const SE = 'Europe/Stockholm';
const now = new Date('2026-12-29T17:00:00Z'); // Tuesday 18:00 in Sweden
const en = translate('en', SE);
const sv = translate('sv', SE);
const plain = (text) => text.replace(/\u00a0/g, ' ');

it('prints midnight as 00:00', () => {
  expect(en.time('2026-12-29T23:00:00Z')).toBe('00:00');
  expect(sv.time('2026-12-29T23:00:00Z')).toBe('00:00');
});

describe('spokenDay', () => {
  it.each([
    ['2026-12-29T18:00:00Z', 'Tonight', 'I kväll'], // Tue 19:00
    ['2026-12-30T00:00:00Z', 'Tonight', 'I natt'], // Wed 01:00
    ['2026-12-30T21:00:00Z', 'Tomorrow', 'I morgon'], // Wed 22:00
    ['2026-12-31T00:00:00Z', 'Overnight to Thursday', 'Natten till torsdag'],
    ['2027-01-02T18:00:00Z', 'Saturday', 'Lördag'],
    ['2027-01-15T18:00:00Z', 'Fri 15 Jan', 'Fre 15 jan'],
  ])('%s is %s, %s', (iso, english, swedish) => {
    expect(en.spokenDay(iso, now)).toBe(english);
    expect(sv.spokenDay(iso, now)).toBe(swedish);
  });
});

it.each([
  ['2026-12-29T17:20:00Z', 'In 20 min', 'Om 20 min'],
  ['2026-12-29T22:05:00Z', 'In 5 h 5 min', 'Om 5 tim 5 min'],
  ['2026-12-30T21:00:00Z', 'In 1 day 4 h', 'Om 1 dag och 4 tim'],
  ['2026-12-31T17:00:00Z', 'In 2 days', 'Om 2 dagar'],
])('counts down to %s', (iso, english, swedish) => {
  expect(en.countdown(iso, now)).toBe(english);
  expect(sv.countdown(iso, now)).toBe(swedish);
});

it('writes numbers the way each language does', () => {
  expect(en.number(35.77, 1)).toBe('35.8');
  expect(sv.number(35.77, 1)).toBe('35,8');
  expect(en.percent(0.394, 1)).toBe('39.4%');
  expect(plain(sv.percent(0.394, 1))).toBe('39,4 %');
});

it('formats stats', () => {
  expect(signed(4)).toBe('+4');
  expect(signed(-25)).toBe('−25');
  expect(signed(0)).toBe('0');
  expect(clock(16.995)).toBe('17:00');
});

it('knows which games are early enough', () => {
  const early = (iso) => startsBefore(iso, 23, SE);
  expect(early('2026-12-30T21:00:00Z')).toBe(true); // 22:00
  expect(early('2026-12-30T21:59:00Z')).toBe(true); // 22:59
  expect(early('2026-12-30T22:00:00Z')).toBe(false); // 23:00
  expect(early('2026-12-31T00:00:00Z')).toBe(false); // 01:00
});
