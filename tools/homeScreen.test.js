import { expect, it } from 'vitest';
import { assetName, TEAMS } from '../src/lib/teams';
import { iconSvg, manifest } from './homeScreen';

it('gives every team its own icon and manifest', () => {
  const icons = new Set(Object.keys(TEAMS).map(iconSvg));
  expect(icons.size).toBeGreaterThan(25); // a few teams share all colours
  expect(manifest('WSH').theme_color).toBe(TEAMS.WSH.body);
  expect(manifest('WSH').icons.map((icon) => icon.purpose)).toContain(
    'maskable'
  );
});

it('stays the same installed app when he changes team', () => {
  expect(manifest('SJS').id).toBe(manifest('WSH').id);
});

it('has a neutral icon for no team or an unknown one', () => {
  expect([null, undefined, 'XYZ'].map(assetName)).toEqual([
    'none',
    'none',
    'none',
  ]);
});
