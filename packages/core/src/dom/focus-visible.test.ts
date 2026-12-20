// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { matchesFocusVisible } from './focus-visible.js';

describe('matchesFocusVisible', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('answers what the element says about :focus-visible', () => {
    const link = document.createElement('a');
    const matches = vi.spyOn(link, 'matches').mockReturnValue(false);
    expect(matchesFocusVisible(link)).toBe(false);
    expect(matches).toHaveBeenCalledWith(':focus-visible');
    matches.mockReturnValue(true);
    expect(matchesFocusVisible(link)).toBe(true);
  });

  it('shows the ring when the engine rejects the selector', () => {
    const link = document.createElement('a');
    vi.spyOn(link, 'matches').mockImplementation(() => {
      throw new SyntaxError("':focus-visible' is not a valid selector");
    });
    expect(matchesFocusVisible(link)).toBe(true);
  });
});
