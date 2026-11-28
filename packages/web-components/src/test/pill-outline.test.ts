import { roundedRectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it } from 'vitest';
import { GhProgress } from '../components/progress.js';
import { GhSkeleton, type GhSkeletonVariant } from '../components/skeleton.js';
import type { SketchParams, SketchyBase } from '../sketchy-base.js';
import { cleanup, mount, setSize } from './fixture.js';

// GHD-75: the progress rail/fill and the skeleton rect/text placeholders are
// clipped to a rounded (pill) box, so their hand-drawn outline must follow
// that radius instead of drawing square corners the clip cuts off.

const SEED = 7;
const INSET = Number.parseFloat(tokens.sys.border.width.default);

function params(el: SketchyBase): SketchParams {
  return (el as unknown as { sketchParams(): SketchParams }).sketchParams();
}

function strokes(el: SketchyBase, selector: string): (string | null)[] {
  return [...(el.shadowRoot?.querySelectorAll(selector) ?? [])].map((p) => p.getAttribute('d'));
}

describe('pill sketch outlines (GHD-75)', () => {
  afterEach(cleanup);

  it('gh-progress traces the rail and fill with comp.progress.radius', async () => {
    const el = await mount(new GhProgress());
    el.value = 50;
    el.seed = SEED;
    await setSize(el, 200, 8);
    const radius = Number.parseFloat(tokens.comp.progress.radius);
    const options = { ...params(el), seed: SEED };
    const rail = roundedRectangle(INSET, INSET, 200 - INSET * 2, 8 - INSET * 2, radius, options);
    const fill = roundedRectangle(INSET, INSET, 100 - INSET * 2, 8 - INSET * 2, radius, options);
    expect(strokes(el, 'path.rail-stroke')).toEqual(rail.strokePaths);
    expect(strokes(el, 'path.bar-stroke')).toEqual(fill.strokePaths);
  });

  const skeletonCases: { variant: GhSkeletonVariant; radius: string }[] = [
    { variant: 'rect', radius: tokens.comp.skeleton.radius },
    { variant: 'text', radius: tokens.sys.radius.pill },
  ];

  for (const { variant, radius } of skeletonCases) {
    it(`gh-skeleton (${variant}) traces its outline with its radius`, async () => {
      const el = await mount(new GhSkeleton());
      el.variant = variant;
      el.seed = SEED;
      await setSize(el, 120, 16);
      const expected = roundedRectangle(0, 0, 120, 16, Number.parseFloat(radius), {
        ...params(el),
        seed: SEED,
      });
      expect(strokes(el, 'svg.sketch path.sketch-stroke')).toEqual(expected.strokePaths);
    });
  }
});
