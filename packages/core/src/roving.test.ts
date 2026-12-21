import { describe, expect, it } from 'vitest';
import { enabledIndexes, firstEnabled, lastEnabled, type NotFound, stepWrapped } from './roving.js';

const MODES: NotFound[] = ['stay', 'fromStart', 'fromMinusOne', 'fromEnds'];

describe('enabledIndexes', () => {
  it('lists the indexes of the items that are not disabled', () => {
    expect(enabledIndexes([{}, { disabled: true }, { disabled: false }, {}])).toEqual([0, 2, 3]);
  });

  it('is empty when every item is disabled', () => {
    expect(enabledIndexes([{ disabled: true }])).toEqual([]);
  });
});

describe('firstEnabled and lastEnabled', () => {
  it('return the ends of the list', () => {
    expect(firstEnabled([1, 3, 4])).toBe(1);
    expect(lastEnabled([1, 3, 4])).toBe(4);
  });

  it('fall back to 0 for an empty list', () => {
    expect(firstEnabled([])).toBe(0);
    expect(lastEnabled([])).toBe(0);
  });
});

describe('stepWrapped', () => {
  const list = [1, 3, 4, 6];

  it.each(MODES)('steps to the next and previous enabled index and wraps (%s)', (notFound) => {
    expect(stepWrapped(list, 3, 1, notFound)).toBe(4);
    expect(stepWrapped(list, 3, -1, notFound)).toBe(1);
    expect(stepWrapped(list, 6, 1, notFound)).toBe(1);
    expect(stepWrapped(list, 1, -1, notFound)).toBe(6);
  });

  it.each(MODES)('returns undefined for an empty list (%s)', (notFound) => {
    expect(stepWrapped([], 0, 1, notFound)).toBeUndefined();
    expect(stepWrapped([], 0, -1, notFound)).toBeUndefined();
  });

  it('does not move from an index outside the list with "stay"', () => {
    expect(stepWrapped(list, 2, 1, 'stay')).toBeUndefined();
    expect(stepWrapped(list, 2, -1, 'stay')).toBeUndefined();
  });

  it('steps from the first enabled index with "fromStart"', () => {
    expect(stepWrapped(list, 2, 1, 'fromStart')).toBe(3);
    expect(stepWrapped(list, 2, -1, 'fromStart')).toBe(6);
  });

  it('steps from just before the first enabled index with "fromMinusOne"', () => {
    expect(stepWrapped(list, 2, 1, 'fromMinusOne')).toBe(1);
    expect(stepWrapped(list, 2, -1, 'fromMinusOne')).toBe(4);
  });

  it('lands on the first or last enabled index with "fromEnds"', () => {
    expect(stepWrapped(list, 2, 1, 'fromEnds')).toBe(1);
    expect(stepWrapped(list, -1, -1, 'fromEnds')).toBe(6);
  });

  it('stays on the only enabled index', () => {
    for (const notFound of MODES) {
      expect(stepWrapped([5], 5, 1, notFound)).toBe(5);
      expect(stepWrapped([5], 5, -1, notFound)).toBe(5);
    }
    for (const notFound of ['fromStart', 'fromMinusOne', 'fromEnds'] as const) {
      expect(stepWrapped([5], 0, 1, notFound)).toBe(5);
      expect(stepWrapped([5], 0, -1, notFound)).toBe(5);
    }
  });
});
