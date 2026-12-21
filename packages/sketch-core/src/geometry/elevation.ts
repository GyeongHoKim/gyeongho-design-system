// Elevation: an offset copy of the outline drawn behind the shape as a drop
// shadow. Geometry only; the renderer picks the shadow color.
import { mulberry32 } from '../prng.js';
import type { Point, SketchOptions } from '../types.js';

// Golden-ratio constant. XOR gives the shadow its own PRNG stream, so toggling
// elevation never changes the foreground strokes.
const SHADOW_SEED_XOR = 0x9e3779b9;

/** True when `o` requests a (positive) elevation shadow. */
export function isElevated(o: SketchOptions): o is SketchOptions & { elevation: number } {
  return typeof o.elevation === 'number' && o.elevation > 0;
}

/** The shadow layer's own seeded PRNG, decoupled from the foreground stream. */
export function shadowRng(seed: number): () => number {
  return mulberry32((seed ^ SHADOW_SEED_XOR) >>> 0);
}

/** Offset every point down-right by `d` px (the drop-shadow displacement). */
export function offsetPoints(points: Point[], d: number): Point[] {
  return points.map(([x, y]) => [x + d, y + d] as Point);
}
