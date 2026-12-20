// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { isComposing } from './is-composing.js';

describe('isComposing', () => {
  it('is true while text is being composed', () => {
    expect(isComposing(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }))).toBe(
      true,
    );
  });

  it('is true for the key that ended a composition, which Safari sends afterwards', () => {
    expect(isComposing(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229 }))).toBe(true);
  });

  it('is false for an ordinary key', () => {
    expect(isComposing(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13 }))).toBe(false);
  });
});
