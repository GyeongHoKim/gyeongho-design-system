// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { lockTextSelection } from './text-selection-lock.js';

describe('lockTextSelection', () => {
  afterEach(() => {
    document.body.style.userSelect = '';
  });

  it('turns text selection off and puts back what the page had', () => {
    document.body.style.userSelect = 'text';
    const release = lockTextSelection();
    expect(document.body.style.userSelect).toBe('none');
    release();
    expect(document.body.style.userSelect).toBe('text');
  });

  it('keeps text selection off until the last holder releases', () => {
    document.body.style.userSelect = 'text';
    const releaseFirst = lockTextSelection();
    const releaseSecond = lockTextSelection();
    releaseFirst();
    expect(document.body.style.userSelect).toBe('none');
    releaseSecond();
    expect(document.body.style.userSelect).toBe('text');
  });

  it('ignores a second release from the same holder', () => {
    document.body.style.userSelect = 'text';
    const releaseFirst = lockTextSelection();
    const releaseSecond = lockTextSelection();
    releaseFirst();
    releaseFirst();
    expect(document.body.style.userSelect).toBe('none');
    releaseSecond();
    expect(document.body.style.userSelect).toBe('text');
  });

  it('leaves a value the page set after the lock was released', () => {
    const release = lockTextSelection();
    release();
    document.body.style.userSelect = 'auto';
    release();
    expect(document.body.style.userSelect).toBe('auto');
  });
});
