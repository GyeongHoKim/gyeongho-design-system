import { afterEach, describe, expect, it } from 'vitest';
import { pinClock } from './pinClock';

const START = new Date(2026, 0, 15, 12, 0, 0);

describe('pinClock', () => {
  let restore: (() => void) | undefined;
  afterEach(() => {
    restore?.();
    restore = undefined;
  });

  it('starts new Date() and Date.now() at the pinned time', () => {
    restore = pinClock(START);
    expect(Math.abs(Date.now() - START.getTime())).toBeLessThan(1000);
    const now = new Date();
    expect([now.getFullYear(), now.getMonth(), now.getDate()]).toEqual([2026, 0, 15]);
  });

  it('lets time keep moving from the pinned time', async () => {
    restore = pinClock(START);
    const before = Date.now();
    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(Date.now() - before).toBeGreaterThanOrEqual(20);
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
    expect(Date()).toBe(new Date(Date.now()).toString());
    expect(Date.UTC(2020, 0, 1)).toBe(1577836800000);
  });

  it('puts the real clock back when restored', () => {
    const realDate = Date;
    pinClock(START)();
    expect(Date).toBe(realDate);
    expect(Math.abs(Date.now() - START.getTime())).toBeGreaterThan(1000);
  });
});
