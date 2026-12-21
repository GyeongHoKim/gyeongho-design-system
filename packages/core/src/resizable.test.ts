import { describe, expect, it } from 'vitest';
import { DEFAULT_PANEL_BOUNDS, initialPanelSizes, panelBounds, resizePair } from './resizable.js';

describe('panelBounds', () => {
  it('fills in 10 and 90 percent for missing sizes', () => {
    expect(panelBounds({})).toEqual({ min: 10, max: 90 });
    expect(DEFAULT_PANEL_BOUNDS).toEqual({ min: 10, max: 90 });
  });

  it('keeps the sizes a panel sets', () => {
    expect(panelBounds({ minSize: 0, maxSize: 50 })).toEqual({ min: 0, max: 50 });
  });
});

describe('initialPanelSizes', () => {
  it('splits the group evenly when no panel sets a default', () => {
    expect(initialPanelSizes([undefined, undefined, undefined, undefined])).toEqual([
      25, 25, 25, 25,
    ]);
  });

  it('gives panels without a default an even share', () => {
    expect(initialPanelSizes([20, undefined])).toEqual([(20 / 70) * 100, (50 / 70) * 100]);
  });

  it('scales defaults so they add up to 100', () => {
    expect(initialPanelSizes([30, 30])).toEqual([50, 50]);
    expect(initialPanelSizes([60, 90])).toEqual([40, 60]);
  });

  it('is empty for an empty group', () => {
    expect(initialPanelSizes([])).toEqual([]);
  });
});

describe('resizePair', () => {
  const free = { min: 0, max: 100 };
  const loose = [free, free];

  it('moves size from one neighbour to the other', () => {
    expect(resizePair([50, 50], 0, 10, loose)).toEqual([60, 40]);
    expect(resizePair([50, 50], 0, -10, loose)).toEqual([40, 60]);
  });

  it('leaves the other panels alone', () => {
    expect(resizePair([30, 30, 40], 1, 10, [free, free, free])).toEqual([30, 40, 30]);
  });

  it('stops the growing panel at its max', () => {
    const bounds = [panelBounds({ maxSize: 70 }), panelBounds({ minSize: 0 })];
    expect(resizePair([50, 50], 0, 40, bounds)).toEqual([70, 30]);
  });

  it('stops the shrinking panel at its min and gives the rest back', () => {
    const bounds = [panelBounds({ maxSize: 100 }), panelBounds({ minSize: 30 })];
    expect(resizePair([50, 50], 0, 40, bounds)).toEqual([70, 30]);
  });

  it('lets the second panel win when both bounds cannot hold', () => {
    const bounds = [panelBounds({ minSize: 60 }), panelBounds({ minSize: 60 })];
    expect(resizePair([50, 50], 0, 0, bounds)).toEqual([40, 60]);
  });

  it('returns undefined when there is no pair at that index', () => {
    expect(resizePair([50, 50], 1, 10, loose)).toBeUndefined();
    expect(resizePair([50, 50], -1, 10, loose)).toBeUndefined();
    expect(resizePair([50, 50], 0, 10, [])).toBeUndefined();
  });

  it('does not change the array it is given', () => {
    const sizes = [50, 50];
    resizePair(sizes, 0, 10, loose);
    expect(sizes).toEqual([50, 50]);
  });
});
