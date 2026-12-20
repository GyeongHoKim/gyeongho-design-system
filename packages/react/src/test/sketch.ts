import { roundedRectangle, type SketchOptions, setForcedSeed } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { type RenderResult, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { expect } from 'vitest';
import { toPx } from '../lib/units.js';
import { MOCK_HEIGHT, MOCK_WIDTH } from './layout.js';

const SEED = 0x5eed;

/** Icons draw in `currentColor`; a sketch path always gets an explicit token colour. */
function isSketchPaint(value: string | null): value is string {
  return value !== null && value !== 'none' && value !== 'currentColor';
}

/** Every colour the sketch paths under `root` are filled or stroked with. */
export function sketchPaints(root: Element): { fills: Set<string>; strokes: Set<string> } {
  const fills = new Set<string>();
  const strokes = new Set<string>();
  for (const path of root.querySelectorAll('svg path')) {
    const fill = path.getAttribute('fill');
    const stroke = path.getAttribute('stroke');
    if (isSketchPaint(fill)) fills.add(fill);
    if (isSketchPaint(stroke)) strokes.add(stroke);
  }
  return { fills, strokes };
}

/**
 * The outline colour of the sketch under `root`. SketchSurface renders the
 * shadow, then the fill, then the outline (see SketchSurface.tsx), so the
 * outline is the last stroked path.
 */
export function outlineStroke(root: Element): string | null {
  const strokes = [...root.querySelectorAll('svg path')]
    .map((path) => path.getAttribute('stroke'))
    .filter(isSketchPaint);
  return strokes.at(-1) ?? null;
}

/**
 * Asserts that `root` draws a sketch that screen readers skip, inside a host
 * with its own stacking context. The sketch paints at `z-index: -1`, so
 * without one an opaque ancestor would cover it (see `sketchHostStyle`).
 */
export function expectDecorativeSketchLayer(root: Element): void {
  const sketch = [...root.querySelectorAll('svg')].find((svg) =>
    [...svg.querySelectorAll('path')].some(
      (path) =>
        isSketchPaint(path.getAttribute('fill')) || isSketchPaint(path.getAttribute('stroke')),
    ),
  );
  expect(sketch, 'no sketch svg found').toBeDefined();
  expect(sketch).toHaveAttribute('aria-hidden', 'true');
  expect(sketch?.parentElement).toHaveStyle({ isolation: 'isolate' });
}

/**
 * Renders `ui` with the sketch seed pinned, so {@link expectTracesRoundedRect}
 * can predict its geometry. A component picks its seed on the first render, so
 * the pin is needed only for that render.
 */
export function renderWithPinnedSeed(ui: ReactElement): RenderResult {
  setForcedSeed(SEED);
  try {
    return render(ui);
  } finally {
    setForcedSeed(null);
  }
}

/**
 * Asserts that the sketch under `root`, rendered by {@link renderWithPinnedSeed},
 * traces a rounded rectangle with corners of `radius` px around the mock box,
 * inset by the default border width.
 */
export function expectTracesRoundedRect(
  root: Element,
  radius: number,
  options: Omit<SketchOptions, 'seed'>,
): void {
  const inset = toPx(tokens.sys.border.width.default);
  const expected = roundedRectangle(
    inset,
    inset,
    MOCK_WIDTH - 2 * inset,
    MOCK_HEIGHT - 2 * inset,
    radius,
    { ...options, seed: SEED },
  );
  const ds = [...root.querySelectorAll('svg path')].map((path) => path.getAttribute('d'));
  expect(ds).toEqual(expect.arrayContaining(expected.strokePaths));
}
