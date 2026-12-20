import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createTypeahead,
  enabledIndexes,
  findTypeaheadMatch,
  nextEnabledIndex,
} from '../roving.js';

describe('enabledIndexes', () => {
  it('lists the indexes of items that are not disabled', () => {
    const items = [{}, { disabled: true }, { disabled: false }, { disabled: true }];
    expect(enabledIndexes(items)).toEqual([0, 2]);
  });

  it('is empty when every item is disabled', () => {
    expect(enabledIndexes([{ disabled: true }])).toEqual([]);
  });
});

describe('nextEnabledIndex', () => {
  const positions = [0, 2, 3];

  it('moves to the next and previous position', () => {
    expect(nextEnabledIndex(positions, 0, 1)).toBe(2);
    expect(nextEnabledIndex(positions, 3, -1)).toBe(2);
  });

  it('wraps past either end', () => {
    expect(nextEnabledIndex(positions, 3, 1)).toBe(0);
    expect(nextEnabledIndex(positions, 0, -1)).toBe(3);
  });

  it('starts from the first or last position when the current index is not one', () => {
    expect(nextEnabledIndex(positions, 1, 1)).toBe(0);
    expect(nextEnabledIndex(positions, -1, -1)).toBe(3);
  });

  it('returns -1 when nothing is enabled', () => {
    expect(nextEnabledIndex([], 0, 1)).toBe(-1);
  });
});

describe('createTypeahead', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('collects keys typed in quick succession, lowercased', () => {
    const typeahead = createTypeahead(500);
    expect(typeahead.push('D')).toBe('d');
    vi.advanceTimersByTime(499);
    expect(typeahead.push('a')).toBe('da');
  });

  it('starts over after a pause', () => {
    const typeahead = createTypeahead(500);
    typeahead.push('d');
    vi.advanceTimersByTime(500);
    expect(typeahead.push('a')).toBe('a');
  });

  it('starts over after reset', () => {
    const typeahead = createTypeahead(500);
    typeahead.push('d');
    typeahead.reset();
    expect(typeahead.push('a')).toBe('a');
    expect(vi.getTimerCount()).toBe(1);
  });
});

describe('findTypeaheadMatch', () => {
  const options = [{ label: 'Apple' }, { label: 'Banana' }, { label: 'Blueberry' }];

  it('finds the first label that starts with the search, ignoring case', () => {
    expect(findTypeaheadMatch(options, 'b')).toBe(options[1]);
    expect(findTypeaheadMatch(options, 'BL')).toBe(options[2]);
  });

  it('finds nothing when no label matches', () => {
    expect(findTypeaheadMatch(options, 'z')).toBeUndefined();
  });
});
