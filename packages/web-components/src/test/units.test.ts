import { describe, expect, it } from 'vitest';
import { toPx } from '../units.js';

describe('toPx', () => {
  it.each([
    ['2px', 2],
    ['1.5px', 1.5],
    ['0', 0],
    ['12', 12],
  ])('reads %j as %d', (value, expected) => {
    expect(toPx(value)).toBe(expected);
  });

  it.each(['', 'px', 'var(--r)', 'auto'])('reads %j as 0', (value) => {
    expect(toPx(value)).toBe(0);
  });
});
