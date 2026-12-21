import { describe, expect, it, vi } from 'vitest';
import type { SketchOptions } from '../types.js';
import { linearizePath, path } from './path.js';

const base: SketchOptions = { roughness: 1.2, bowing: 1, seed: 7 };

describe('linearizePath', () => {
  it('parses absolute move + line into one open subpath', () => {
    const sp = linearizePath('M0 0 L10 0 L10 10');
    expect(sp).toHaveLength(1);
    expect(sp[0]?.closed).toBe(false);
    expect(sp[0]?.points).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
  });

  it('resolves relative commands against the running point', () => {
    const sp = linearizePath('M10 10 l5 0 l0 5');
    expect(sp[0]?.points).toEqual([
      [10, 10],
      [15, 10],
      [15, 15],
    ]);
  });

  it('treats implicit repeated coordinates after M as lineto', () => {
    const sp = linearizePath('M0 0 1 1 2 2');
    expect(sp[0]?.points).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
    ]);
  });

  it('expands H and V into absolute points', () => {
    const sp = linearizePath('M0 0 H10 V10 h-10 v-10');
    expect(sp[0]?.points).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ]);
  });

  it('closes a subpath on Z and starts a fresh one on the next M', () => {
    const sp = linearizePath('M0 0 H10 V10 Z M20 20 H30');
    expect(sp).toHaveLength(2);
    expect(sp[0]?.closed).toBe(true);
    expect(sp[1]?.closed).toBe(false);
    expect(sp[1]?.points[0]).toEqual([20, 20]);
  });

  it('flattens a cubic Bézier into multiple segments ending at its endpoint', () => {
    const sp = linearizePath('M0 0 C0 50 100 50 100 0');
    const pts = sp[0]?.points ?? [];
    expect(pts.length).toBeGreaterThan(2);
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1]).toEqual([100, 0]);
  });

  it('flattens a quadratic Bézier ending at its endpoint', () => {
    const sp = linearizePath('M0 0 Q50 50 100 0');
    const pts = sp[0]?.points ?? [];
    expect(pts.length).toBeGreaterThan(2);
    expect(pts[pts.length - 1]).toEqual([100, 0]);
  });

  it('reflects the control point for the smooth-cubic S shorthand', () => {
    const sp = linearizePath('M0 0 C0 10 10 10 10 0 S20 -10 20 0');
    const pts = sp[0]?.points ?? [];
    expect(pts[pts.length - 1]).toEqual([20, 0]);
  });

  it('flattens an arc from start to end point', () => {
    const sp = linearizePath('M0 0 A10 10 0 0 1 20 0');
    const pts = sp[0]?.points ?? [];
    expect(pts.length).toBeGreaterThan(2);
    const last = pts[pts.length - 1] ?? [0, 0];
    expect(last[0]).toBeCloseTo(20, 5);
    expect(last[1]).toBeCloseTo(0, 5);
  });

  it('parses arc flags packed without separators', () => {
    const sp = linearizePath('M0 0a10 10 0 0110 10');
    const pts = sp[0]?.points ?? [];
    const last = pts[pts.length - 1] ?? [0, 0];
    expect(last[0]).toBeCloseTo(10, 5);
    expect(last[1]).toBeCloseTo(10, 5);
  });

  it('throws on data that does not begin with a moveto', () => {
    expect(() => linearizePath('L10 10')).toThrow();
  });

  // Each shorthand is checked against the explicit curve it stands for, so the
  // assertions hold however finely the curve is sampled.
  it.each([
    [
      'S after C reflects the previous second control point',
      'M0 0 C0 10 10 10 10 0 S20 -10 20 0',
      'M0 0 C0 10 10 10 10 0 C10 -10 20 -10 20 0',
    ],
    [
      'S after S keeps reflecting the chain',
      'M0 0 C0 10 10 10 10 0 S20 -10 20 0 S30 10 30 0',
      'M0 0 C0 10 10 10 10 0 C10 -10 20 -10 20 0 C20 10 30 10 30 0',
    ],
    [
      'S after a line uses the current point as its first control',
      'M0 0 C0 10 10 10 10 0 L20 0 S30 10 40 0',
      'M0 0 C0 10 10 10 10 0 L20 0 C20 0 30 10 40 0',
    ],
    [
      'S after Q does not reflect the quadratic control',
      'M0 0 Q5 10 10 0 S20 10 30 0',
      'M0 0 Q5 10 10 0 C10 0 20 10 30 0',
    ],
    [
      'T after Q reflects the previous control point',
      'M0 0 Q10 10 20 0 T40 0',
      'M0 0 Q10 10 20 0 Q30 -10 40 0',
    ],
    [
      'T after T keeps reflecting the chain',
      'M0 0 Q10 10 20 0 T40 0 T60 0',
      'M0 0 Q10 10 20 0 Q30 -10 40 0 Q50 10 60 0',
    ],
    [
      'T after C uses the current point as its control',
      'M0 0 C0 10 10 10 10 0 T30 0',
      'M0 0 C0 10 10 10 10 0 Q10 0 30 0',
    ],
    [
      'relative c and s match their absolute forms',
      'M5 5 c0 10 10 10 10 0 s10 -10 10 0',
      'M5 5 C5 15 15 15 15 5 S25 -5 25 5',
    ],
    [
      'relative q and t match their absolute forms',
      'M5 5 q10 10 20 0 t20 0',
      'M5 5 Q15 15 25 5 T45 5',
    ],
    ['relative a matches its absolute form', 'M5 5 a10 10 0 0 1 20 0', 'M5 5 A10 10 0 0 1 25 5'],
    [
      'relative m after Z is measured from the closed start point',
      'M10 10 H20 V20 Z m5 5 h10',
      'M10 10 H20 V20 Z M15 15 H25',
    ],
  ])('%s', (_name, shorthand, explicit) => {
    expect(linearizePath(shorthand)).toEqual(linearizePath(explicit));
  });

  it('ignores a closepath that follows another closepath', () => {
    expect(linearizePath('M0 0 H10 V10 Z Z')).toEqual(linearizePath('M0 0 H10 V10 Z'));
  });

  it('starts a fresh subpath at the close point for each draw after Z', () => {
    const sp = linearizePath('M0 0 H10 V10 Z C0 10 10 10 10 0 Z Q5 5 0 10');
    expect(sp.map((s) => s.closed)).toEqual([true, true, false]);
    expect(sp[1]?.points[0]).toEqual([0, 0]);
    expect(sp[2]?.points[0]).toEqual([0, 0]);
  });
});

describe('path', () => {
  const square = 'M0 0 H40 V40 H0 Z';

  it('double-strokes every flattened edge (2 paths per segment)', () => {
    const r = path('M0 0 L10 0 L10 10', base);
    expect(r.strokePaths).toHaveLength(4); // 2 edges × double-stroke
    for (const d of r.strokePaths) {
      expect(d).toMatch(/^M[-\d.]+ [-\d.]+ C/);
    }
  });

  it('closes the loop for a Z subpath (4 edges for a square)', () => {
    const r = path(square, base);
    expect(r.strokePaths).toHaveLength(8); // 4 edges × double-stroke
  });

  it('has no fill by default', () => {
    expect(path(square, base).fillPaths).toEqual([]);
  });

  it('fills a closed subpath when fillStyle is set', () => {
    const r = path(square, { ...base, fillStyle: 'hachure', hachureGap: 6 });
    expect(r.fillPaths.length).toBeGreaterThan(0);
  });

  it('does not fill an open subpath', () => {
    const r = path('M0 0 L40 0 L40 40', { ...base, fillStyle: 'hachure', hachureGap: 6 });
    expect(r.fillPaths).toEqual([]);
  });

  it('hollows a hole in a compound path (even-odd across subpaths)', () => {
    // Outer 100×100 square + inner 40×40 hole, both closed, filled with axis
    // aligned hachure (no jitter). The hole must NOT be filled solid: fill must
    // cover the centre of a plain square yet leave the donut's hole centre
    // empty (the scan line splits into two spans flanking the hole).
    const opts = {
      ...base,
      roughness: 0,
      bowing: 0,
      fillStyle: 'hachure' as const,
      hachureGap: 10,
      hachureAngle: 0,
    };

    // With angle 0 + roughness 0 every fill stroke is a horizontal segment; the
    // first/last coordinate pairs of its `d` string are its endpoints.
    const coversCentre = (paths: string[]): boolean => {
      for (const d of paths) {
        const n = [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
        const y1 = n[1] ?? Number.NaN;
        const x1 = n[0] ?? Number.NaN;
        const x2 = n[n.length - 2] ?? Number.NaN;
        if (Math.abs(y1 - 45) < 1 && Math.min(x1, x2) <= 50 && Math.max(x1, x2) >= 50) {
          return true;
        }
      }
      return false;
    };

    const solidSquare = path('M0 0 H100 V100 H0 Z', opts);
    const donut = path('M0 0 H100 V100 H0 Z M30 30 H70 V70 H30 Z', opts);
    expect(donut.fillPaths.length).toBeGreaterThan(0);
    expect(coversCentre(solidSquare.fillPaths)).toBe(true); // solid: filled through (50,45)
    expect(coversCentre(donut.fillPaths)).toBe(false); // donut: (50,45) is in the hole
  });

  it('continues a fresh subpath after Z without a new M', () => {
    // M0 0 H10 V10 Z draws a closed triangle; the trailing `L20 20` must start a
    // new OPEN subpath at the close point, not corrupt the closed one.
    const sp = linearizePath('M0 0 H10 V10 Z L20 20');
    expect(sp).toHaveLength(2);
    expect(sp[0]?.closed).toBe(true);
    expect(sp[0]?.points).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
    expect(sp[1]?.closed).toBe(false);
    expect(sp[1]?.points).toEqual([
      [0, 0],
      [20, 20],
    ]);
  });

  it('degrades gracefully on malformed input (returns empty, does not throw)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      let r: ReturnType<typeof path> | undefined;
      expect(() => {
        r = path('not a path !!!', base);
      }).not.toThrow();
      expect(r).toEqual({ strokePaths: [], fillPaths: [] });
      expect(warn).toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it('same seed → byte-identical output (determinism)', () => {
    expect(path(square, base)).toEqual(path(square, base));
  });

  it('different seed → different output', () => {
    const a = path(square, base);
    const b = path(square, { ...base, seed: 99 });
    expect(a.strokePaths).not.toEqual(b.strokePaths);
  });

  it('roughness 0 + bowing 0 keeps the first horizontal edge flat at y = 0', () => {
    const r = path('M0 0 H40', { ...base, roughness: 0, bowing: 0 });
    for (const d of r.strokePaths) {
      const ys = [...d.matchAll(/-?\d+(?:\.\d+)?/g)]
        .map((m) => Number(m[0]))
        .filter((_, i) => i % 2 === 1);
      for (const y of ys) {
        expect(y).toBe(0);
      }
    }
  });

  it('matches the golden snapshot (regression lock)', () => {
    const r = path('M0 0 C0 30 30 30 30 0 L60 0 A15 15 0 0 1 60 30 Z', {
      roughness: 1.5,
      bowing: 1,
      seed: 42,
    });
    expect(r).toMatchSnapshot();
  });
});
