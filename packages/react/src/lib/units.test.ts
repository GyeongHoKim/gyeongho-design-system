import { describe, expect, it } from 'vitest';
import { outlineRadius } from './units.js';

describe('outlineRadius', () => {
  it('uses the token radius when no override is given', () => {
    expect(outlineRadius(undefined, '8px')).toBe(8);
  });

  // A JavaScript caller may clear a style with null, which React DOM treats as unset.
  it('uses the token radius for a null override', () => {
    expect(outlineRadius(null, '8px')).toBe(8);
  });

  it.each([
    [24, 24],
    [0, 0],
    ['24px', 24],
    [' 1.5px ', 1.5],
    ['0', 0],
  ])('honours a px override %j', (override, expected) => {
    expect(outlineRadius(override, '8px')).toBe(expected);
  });

  it.each(['50%', '1rem', 'var(--r)', '4px 8px', '12', 'px', '1.px', '-4px'])(
    'falls back to the token for %j, which needs layout to resolve',
    (override) => {
      expect(outlineRadius(override, '8px')).toBe(8);
    },
  );

  it('parses adversarial input in linear time', () => {
    // A long run of zeros with no valid suffix made the old `\d*\.?\d+px` regex backtrack.
    const evil = `${'0'.repeat(50_000)}x`;
    const start = performance.now();
    expect(outlineRadius(evil, '8px')).toBe(8);
    expect(outlineRadius(`${'0'.repeat(50_000)}.5px`, '8px')).toBe(0.5);
    expect(performance.now() - start).toBeLessThan(100);
  });
});
