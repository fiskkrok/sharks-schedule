import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pickLanguage, TEXTS, translate } from './translate';

const { en, sv } = TEXTS;

/** Every key with what kind of value it holds, nested ones included. */
const outline = (value, path = '') =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, v]) => outline(v, `${path}.${key}`))
    : [
        `${path}: ${typeof value}${value?.length && typeof value === 'function' ? value.length : ''}`,
      ];

it('has every text in both languages', () => {
  expect(outline(sv).sort()).toEqual(outline(en).sort());
});

it('uses no text that is missing', () => {
  const known = new Set(Object.keys(translate('en')));
  known.add('setLanguage');
  const files = readdirSync('src/components').map((f) => `src/components/${f}`);
  for (const file of [...files, 'src/App.jsx']) {
    const used = readFileSync(file, 'utf8').matchAll(/\btext\.(\w+)/g);
    for (const [, key] of used) expect(known, `${file}: ${key}`).toContain(key);
  }
});

describe('picking a language', () => {
  it.each([
    [['sv-SE', 'en-US'], 'sv'],
    [['en-US', 'sv-SE'], 'en'],
    [['de-DE', 'sv'], 'sv'],
    [['fi-FI'], 'en'],
    [[], 'en'],
  ])('%s gives %s', (preferred, expected) => {
    expect(pickLanguage(preferred)).toBe(expected);
  });
});

describe('Swedish', () => {
  const game = {
    us: { name: 'Capitals' },
    them: { name: 'Islanders', place: 'New York' },
    home: false,
  };

  it('says who is at home', () => {
    expect(sv.opponent(game)).toBe('borta mot New York Islanders');
    expect(sv.opponentLine(game)).toBe('Borta mot New York Islanders');
    expect(sv.opponentShort(game)).toBe('Islanders\u00a0(b)');
    expect(sv.matchup(game)).toBe('Islanders – Capitals');
    expect(sv.matchup({ ...game, home: true })).toBe('Capitals – Islanders');
  });

  it('gets genitives and plurals right', () => {
    expect(sv.among.D('Capitals')).toBe('Bland Capitals backar');
    expect(sv.among.D('Kraken')).toBe('Bland Krakens backar');
    expect(sv.points({ goals: 2, assists: 1 })).toBe('2 mål, 1 assist');
    expect(sv.hits(1)).toBe('1 tackling');
    expect(sv.hits(3)).toBe('3 tacklingar');
    expect([1, 2, 3].map(sv.period)).toEqual([
      '1:a perioden',
      '2:a perioden',
      '3:e perioden',
    ]);
  });
});
