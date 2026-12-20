import { describe, expect, it } from 'vitest';
import { toPx } from './units.js';

describe('toPx', () => {
  it('reads the number in a px length', () => {
    expect(toPx('2px')).toBe(2);
    expect(toPx('1.5px')).toBe(1.5);
    expect(toPx('0')).toBe(0);
  });

  it('returns 0 for a value with no leading number', () => {
    expect(toPx('')).toBe(0);
    expect(toPx('var(--x)')).toBe(0);
  });
});
