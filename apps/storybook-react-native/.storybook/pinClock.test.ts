import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pinClock } from './pinClock';

const START = new Date(2026, 0, 15, 12, 0, 0);
// The underlying clock is faked so every assertion uses exact instants, not
// the runner's timing.
const REAL_NOW = Date.UTC(2030, 5, 1, 8, 0, 0);

describe('pinClock', () => {
  let restore: (() => void) | undefined;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(REAL_NOW);
  });
  afterEach(() => {
    restore?.();
    restore = undefined;
    vi.useRealTimers();
  });

  it('starts new Date() and Date.now() at the pinned time', () => {
    restore = pinClock(START);
    expect(Date.now()).toBe(START.getTime());
    expect(new Date().getTime()).toBe(START.getTime());
  });

  it('lets time keep moving from the pinned time', () => {
    restore = pinClock(START);
    vi.setSystemTime(REAL_NOW + 1500);
    expect(Date.now()).toBe(START.getTime() + 1500);
    expect(new Date().getTime()).toBe(START.getTime() + 1500);
  });

  it('leaves dates built from explicit values alone', () => {
    restore = pinClock(START);
    expect(new Date(0).getTime()).toBe(0);
    expect(new Date(2020, 4, 1).getFullYear()).toBe(2020);
    expect(new Date('2021-03-04T00:00:00Z').toISOString()).toBe('2021-03-04T00:00:00.000Z');
  });

  it('keeps Date behaving like the built-in', () => {
    restore = pinClock(START);
    const now = new Date();
    expect(now).toBeInstanceOf(Date);
    expect(Object.prototype.toString.call(now)).toBe('[object Date]');
    expect(Date()).toBe(START.toString());
    expect(Date.UTC(2020, 0, 1)).toBe(1577836800000);
  });

  it('puts the original clock back when restored', () => {
    const originalDate = Date;
    pinClock(START)();
    expect(Date).toBe(originalDate);
    expect(Date.now()).toBe(REAL_NOW);
  });
});
