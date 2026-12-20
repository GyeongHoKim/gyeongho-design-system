import { describe, expect, it } from 'vitest';
import { ellipse } from './geometry/ellipse.js';
import { path } from './geometry/path.js';
import { polygon } from './geometry/polygon.js';
import { rectangle } from './geometry/rectangle.js';
import { roundedRectangle } from './geometry/rounded-rectangle.js';
import type { Point, SketchDrawable, SketchOptions } from './types.js';

// The per-shape snapshots only record unfilled, flat strokes. These lock the
// fill and shadow output too, so a filler or elevation refactor that changes a
// single coordinate fails here.

const base: SketchOptions = {
  roughness: 1.2,
  bowing: 1,
  seed: 1234,
  hachureGap: 6,
  hachureAngle: -41,
};

const triangle: Point[] = [
  [0, 0],
  [40, 0],
  [20, 30],
];

const fillStyles = ['hachure', 'cross-hatch', 'solid', 'zigzag', 'dots'] as const;

const shapes: Array<[name: string, draw: (o: SketchOptions) => SketchDrawable]> = [
  ['rectangle', (o) => rectangle(0, 0, 40, 30, o)],
  ['ellipse', (o) => ellipse(0, 0, 40, 30, o)],
  ['roundedRectangle', (o) => roundedRectangle(0, 0, 40, 30, 8, o)],
  ['polygon', (o) => polygon(triangle, o)],
  ['path', (o) => path('M0 0 L40 0 L20 30 Z', o)],
  // The inner square is a hole, so this case runs the even-odd fill.
  ['compound path', (o) => path('M0 0H40V40H0Z M10 10H30V30H10Z', o)],
];

describe('golden output', () => {
  describe.each(shapes)('%s', (_name, draw) => {
    it.each(fillStyles)('fillStyle %s', (fillStyle) => {
      const drawable = draw({ ...base, fillStyle });
      expect(drawable.fillPaths.length).toBeGreaterThan(0);
      expect(drawable).toMatchSnapshot();
    });

    it('elevation', () => {
      const drawable = draw({ ...base, elevation: 4 });
      expect(drawable.shadowPaths?.length).toBeGreaterThan(0);
      expect(drawable).toMatchSnapshot();
    });
  });
});
