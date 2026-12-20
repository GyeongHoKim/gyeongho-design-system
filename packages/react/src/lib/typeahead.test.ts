import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTypeahead, findTypeaheadMatch } from './typeahead.js';

describe('createTypeahead', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('collects keys in lower case', () => {
    const typeahead = createTypeahead(500);
    expect(typeahead.push('D')).toBe('d');
    expect(typeahead.push('a')).toBe('da');
  });

  it('starts again after the reset time without a key', () => {
    const typeahead = createTypeahead(500);
    typeahead.push('d');
    vi.advanceTimersByTime(499);
    expect(typeahead.push('a')).toBe('da');
    vi.advanceTimersByTime(499);
    expect(typeahead.push('t')).toBe('dat');
    vi.advanceTimersByTime(500);
    expect(typeahead.push('b')).toBe('b');
  });

  it('starts again at once after reset()', () => {
    const typeahead = createTypeahead(500);
    typeahead.push('d');
    typeahead.reset();
    expect(typeahead.push('b')).toBe('b');
    expect(vi.getTimerCount()).toBe(1);
    typeahead.reset();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('findTypeaheadMatch', () => {
  const options = [{ label: '' }, { label: 'Apple' }, { label: 'Banana' }, { label: 'Blueberry' }];

  it('finds the first label that starts with the search, ignoring case', () => {
    expect(findTypeaheadMatch(options, 'b')).toBe(options[2]);
    expect(findTypeaheadMatch(options, 'BL')).toBe(options[3]);
  });

  it('finds nothing when no label starts with the search', () => {
    expect(findTypeaheadMatch(options, 'ap1')).toBeUndefined();
  });

  it('never matches an empty search or an empty label', () => {
    expect(findTypeaheadMatch(options, '')).toBeUndefined();
    expect(findTypeaheadMatch([{ label: '' }], '')).toBeUndefined();
  });
});
