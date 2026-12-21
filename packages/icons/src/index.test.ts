import { linearizePath } from '@ghds/sketch-core';
import { describe, expect, it } from 'vitest';
import { getIconPath, ICON_VIEWBOX, iconNames, iconPaths, iconSeed, isIconName } from './index.js';

describe('@ghds/icons', () => {
  it('exposes a non-empty, sorted list of icon names', () => {
    expect(iconNames.length).toBeGreaterThan(0);
    expect([...iconNames]).toEqual([...iconNames].sort());
  });

  // The renderers draw icons through sketch-core's path(), which turns a parse
  // error into an empty drawable. Parsing strictly here keeps a typo from
  // shipping as a blank icon.
  it.each(iconNames)('%s parses to points inside the grid', (name) => {
    const d = iconPaths[name];
    expect(d).toMatch(/^M/);

    const points = linearizePath(d).flatMap((subpath) => subpath.points);
    expect(points.length).toBeGreaterThan(0);
    for (const [x, y] of points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(ICON_VIEWBOX);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(ICON_VIEWBOX);
    }
  });

  it('isIconName narrows known vs unknown names', () => {
    expect(isIconName('close')).toBe(true);
    expect(isIconName('definitely-not-an-icon')).toBe(false);
  });

  it('getIconPath returns the same string as the map', () => {
    expect(getIconPath('close')).toBe(iconPaths.close);
  });

  it('ships sun and moon icons for light/dark theme toggles', () => {
    expect(iconNames).toEqual(expect.arrayContaining(['sun', 'moon']));
  });

  it('exposes the 24×24 authoring grid', () => {
    expect(ICON_VIEWBOX).toBe(24);
  });

  describe('iconSeed', () => {
    it('is deterministic for a given name', () => {
      expect(iconSeed('search')).toBe(iconSeed('search'));
    });

    it('produces a positive 32-bit integer', () => {
      for (const name of iconNames) {
        const seed = iconSeed(name);
        expect(Number.isInteger(seed)).toBe(true);
        expect(seed).toBeGreaterThan(0);
        expect(seed).toBeLessThanOrEqual(0xffffffff);
      }
    });

    it('differs across most names (low collision)', () => {
      const seeds = new Set(iconNames.map(iconSeed));
      expect(seeds.size).toBe(iconNames.length);
    });
  });
});
