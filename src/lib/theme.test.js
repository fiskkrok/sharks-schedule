import { describe, expect, it } from 'vitest';
import { TEAMS } from './teams';
import { buildTheme, contrast, hexToOklch, oklchToHex } from './theme';

it('covers the whole league', () => {
  expect(Object.keys(TEAMS)).toHaveLength(32);
});

it('converts colours without drifting', () => {
  for (const hex of ['#c8102e', '#006d75', '#00205b', '#ffffff', '#0d0d0d']) {
    expect(oklchToHex(hexToOklch(hex))).toBe(hex);
  }
});

// WCAG AA: 4.5 for text, 3 for large type and graphics.
describe.each([...Object.keys(TEAMS), null])('%s', (team) => {
  it.each(['light', 'dark'])('is readable in %s mode', (mode) => {
    const t = buildTheme(team, mode);
    expect(contrast(t.ink, t.page)).toBeGreaterThanOrEqual(7);
    expect(contrast(t.muted, t.page)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.muted, t.raised)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.accent, t.page)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.accent, t.raised)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['on-body'], t.body)).toBeGreaterThanOrEqual(4.5);
    // The number stands out from the sweater, or its outline does.
    expect(
      Math.max(contrast(t.number, t.body), contrast(t.number, t.trim))
    ).toBeGreaterThanOrEqual(3);
  });
});
