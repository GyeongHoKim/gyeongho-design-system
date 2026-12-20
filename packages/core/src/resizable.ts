/** The smallest and largest size, in percent of the group, a panel may take. */
export interface PanelBounds {
  min: number;
  max: number;
}

/** The bounds of a panel that sets neither `minSize` nor `maxSize`. */
export const DEFAULT_PANEL_BOUNDS: Readonly<PanelBounds> = { min: 10, max: 90 };

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** A panel's bounds, filling in {@link DEFAULT_PANEL_BOUNDS} for what it leaves out. */
export function panelBounds(panel: { minSize?: number; maxSize?: number }): PanelBounds {
  return {
    min: panel.minSize ?? DEFAULT_PANEL_BOUNDS.min,
    max: panel.maxSize ?? DEFAULT_PANEL_BOUNDS.max,
  };
}

/**
 * The starting sizes of a group's panels, in percent. A panel without a
 * `defaultSize` gets an even share, and the result is scaled to add up to 100
 * so defaults that overshoot or fall short still fill the group.
 */
export function initialPanelSizes(defaultSizes: readonly (number | undefined)[]): number[] {
  const count = defaultSizes.length;
  if (count === 0) {
    return [];
  }
  const even = 100 / count;
  const raw = defaultSizes.map((size) => size ?? even);
  const total = raw.reduce((sum, value) => sum + value, 0);
  return total > 0 ? raw.map((value) => (value / total) * 100) : raw;
}

/**
 * `sizes` after the handle between panel `before` and panel `before + 1` moves
 * by `deltaPct`. The two panels keep their combined size, so no other panel
 * moves, and each stays within its bounds. `undefined` when there is no such
 * pair.
 */
export function resizePair(
  sizes: readonly number[],
  before: number,
  deltaPct: number,
  bounds: readonly PanelBounds[],
): number[] | undefined {
  const a = before;
  const b = before + 1;
  const sizeA = sizes[a];
  const sizeB = sizes[b];
  const boundsA = bounds[a];
  const boundsB = bounds[b];
  if (sizeA === undefined || sizeB === undefined || !boundsA || !boundsB) {
    return undefined;
  }
  const pairTotal = sizeA + sizeB;
  const clampedA = clamp(sizeA + deltaPct, boundsA.min, boundsA.max);
  // B's bounds win over A's: A takes whatever room B leaves.
  const nextB = clamp(pairTotal - clampedA, boundsB.min, boundsB.max);
  const next = [...sizes];
  next[a] = pairTotal - nextB;
  next[b] = nextB;
  return next;
}
