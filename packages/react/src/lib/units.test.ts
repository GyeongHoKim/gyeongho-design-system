import { describe, expect, it } from 'vitest';
import { outlineRadius } from './units.js';

describe('outlineRadius', () => {
  it('uses the token radius when no override is given', () => {
    expect(outlineRadius(undefined, '8px')).toBe(8);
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

  it.each(['50%', '1rem', 'var(--r)', '4px 8px', '12'])(
    'falls back to the token for %j, which needs layout to resolve',
    (override) => {
      expect(outlineRadius(override, '8px')).toBe(8);
    },
  );
});
