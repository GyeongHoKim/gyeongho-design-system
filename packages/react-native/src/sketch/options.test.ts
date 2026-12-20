import { line, rectangle, roundedRectangle, setForcedSeed } from '@ghds/sketch-core';
import { describe, expect, it } from 'vitest';
import { buildOutline, makeSeed, type SketchParams, sketchMidline } from './options.js';

const PARAMS: SketchParams = { roughness: 1.4, bowing: 2, seed: 42 };

describe('buildOutline (rectangle)', () => {
  it('returns null before the component is measured (zero size)', () => {
    expect(buildOutline('rectangle', { width: 0, height: 0 }, 2, PARAMS)).toBeNull();
  });

  it('returns null when the inset collapses the rectangle', () => {
    expect(buildOutline('rectangle', { width: 3, height: 3 }, 2, PARAMS)).toBeNull();
  });

  it('produces stroke paths for a measured size', () => {
    const drawable = buildOutline('rectangle', { width: 120, height: 48 }, 2, PARAMS);
    expect(drawable).not.toBeNull();
    expect(drawable?.strokePaths.length).toBeGreaterThan(0);
    expect(drawable?.strokePaths.every((d) => d.startsWith('M'))).toBe(true);
  });

  it('is deterministic: same seed + size yields identical geometry (no jitter)', () => {
    const a = buildOutline('rectangle', { width: 120, height: 48 }, 2, PARAMS);
    const b = buildOutline('rectangle', { width: 120, height: 48 }, 2, PARAMS);
    expect(a?.strokePaths).toEqual(b?.strokePaths);
  });

  it('regenerates geometry when the size changes', () => {
    const a = buildOutline('rectangle', { width: 120, height: 48 }, 2, PARAMS);
    const b = buildOutline('rectangle', { width: 200, height: 48 }, 2, PARAMS);
    expect(a?.strokePaths).not.toEqual(b?.strokePaths);
  });

  it('emits fill paths only when a fill style is requested', () => {
    const unfilled = buildOutline('rectangle', { width: 120, height: 48 }, 2, PARAMS);
    const filled = buildOutline('rectangle', { width: 120, height: 48 }, 2, {
      ...PARAMS,
      fillStyle: 'hachure',
      hachureGap: 8,
      hachureAngle: -41,
    });
    expect(unfilled?.fillPaths.length).toBe(0);
    expect(filled?.fillPaths.length).toBeGreaterThan(0);
  });

  it('emits shadow paths only when elevation is positive', () => {
    const flat = buildOutline('rectangle', { width: 120, height: 48 }, 2, {
      ...PARAMS,
      elevation: 0,
    });
    const raised = buildOutline('rectangle', { width: 120, height: 48 }, 2, {
      ...PARAMS,
      elevation: 4,
    });
    expect(flat?.shadowPaths ?? []).toHaveLength(0);
    expect(raised?.shadowPaths?.length ?? 0).toBeGreaterThan(0);
  });
});

describe('buildOutline (ellipse)', () => {
  it('returns null before the component is measured (zero size)', () => {
    expect(buildOutline('ellipse', { width: 0, height: 0 }, 2, PARAMS)).toBeNull();
  });

  it('produces stroke paths for a measured size', () => {
    const drawable = buildOutline('ellipse', { width: 24, height: 24 }, 2, PARAMS);
    expect(drawable).not.toBeNull();
    expect(drawable?.strokePaths.length).toBeGreaterThan(0);
  });

  it('produces different geometry than a rectangle of the same size', () => {
    const rect = buildOutline('rectangle', { width: 24, height: 24 }, 2, PARAMS);
    const circle = buildOutline('ellipse', { width: 24, height: 24 }, 2, PARAMS);
    expect(rect?.strokePaths).not.toEqual(circle?.strokePaths);
  });

  it('emits fill paths only when a fill style is requested', () => {
    const unfilled = buildOutline('ellipse', { width: 24, height: 24 }, 2, PARAMS);
    const filled = buildOutline('ellipse', { width: 24, height: 24 }, 2, {
      ...PARAMS,
      fillStyle: 'solid',
    });
    expect(unfilled?.fillPaths.length).toBe(0);
    expect(filled?.fillPaths.length).toBeGreaterThan(0);
  });

  it('emits shadow paths only when elevation is positive', () => {
    const flat = buildOutline('ellipse', { width: 24, height: 24 }, 2, { ...PARAMS, elevation: 0 });
    const raised = buildOutline('ellipse', { width: 24, height: 24 }, 2, {
      ...PARAMS,
      elevation: 4,
    });
    expect(flat?.shadowPaths ?? []).toHaveLength(0);
    expect(raised?.shadowPaths?.length ?? 0).toBeGreaterThan(0);
  });
});

describe('makeSeed', () => {
  it('returns a finite unsigned 32-bit integer', () => {
    const seed = makeSeed();
    expect(Number.isInteger(seed)).toBe(true);
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThanOrEqual(0xffffffff);
  });

  it('varies across instances mounted in the same tick', () => {
    const seeds = new Set(Array.from({ length: 50 }, () => makeSeed()));
    expect(seeds.size).toBeGreaterThan(1);
  });

  it('returns the host-pinned seed for snapshot determinism (GHD-45)', () => {
    setForcedSeed(0x5eed);
    try {
      const seeds = new Set(Array.from({ length: 10 }, () => makeSeed()));
      expect([...seeds]).toEqual([0x5eed]);
    } finally {
      setForcedSeed(null);
    }
  });
});

describe('buildOutline (radius)', () => {
  it('uses roundedRectangle when radius > 0', () => {
    expect(
      buildOutline('rectangle', { width: 120, height: 48 }, 2, { ...PARAMS, radius: 9999 }),
    ).toEqual(roundedRectangle(2, 2, 116, 44, 9999, { roughness: 1.4, bowing: 2, seed: 42 }));
  });

  it('without radius → unchanged rectangle output', () => {
    expect(buildOutline('rectangle', { width: 120, height: 48 }, 2, PARAMS)).toEqual(
      rectangle(2, 2, 116, 44, { roughness: 1.4, bowing: 2, seed: 42 }),
    );
  });

  it('ellipse ignores radius', () => {
    expect(
      buildOutline('ellipse', { width: 120, height: 48 }, 2, { ...PARAMS, radius: 9999 }),
    ).toEqual(buildOutline('ellipse', { width: 120, height: 48 }, 2, PARAMS));
  });
});

describe('sketchMidline', () => {
  const options = { roughness: 1.4, bowing: 2, seed: 42 };

  it('returns null before the box is measured', () => {
    expect(sketchMidline({ width: 0, height: 0 }, 'horizontal', options)).toBeNull();
    expect(sketchMidline({ width: 200, height: 0 }, 'vertical', options)).toBeNull();
  });

  it('runs a horizontal line across the middle of the box', () => {
    expect(sketchMidline({ width: 200, height: 4 }, 'horizontal', options)).toEqual(
      line(0, 2, 200, 2, options),
    );
  });

  it('runs a vertical line down the middle of the box', () => {
    expect(sketchMidline({ width: 4, height: 120 }, 'vertical', options)).toEqual(
      line(2, 0, 2, 120, options),
    );
  });
});
