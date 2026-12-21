import { waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';

/** The window size `stubViewport` gives floating-ui to flip and shift within. */
export const VIEWPORT = { width: 1024, height: 768 } as const;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * jsdom reports a 0×0 viewport, which would make floating-ui flip and shift
 * every panel. Undo with `vi.restoreAllMocks()`.
 */
export function stubViewport(): void {
  const root = document.documentElement;
  vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(VIEWPORT.width);
  vi.spyOn(root, 'clientHeight', 'get').mockReturnValue(VIEWPORT.height);
}

/**
 * A trigger far enough from every viewport edge that no placement flips or
 * shifts. Panels measure 0×0 in jsdom, so a panel's corner lands right on the
 * point its placement and offset pick.
 */
export const TRIGGER_BOX: Box = { x: 200, y: 300, width: 80, height: 20 };

/** Gives `element` a layout box, since jsdom measures everything as 0×0. */
export function stubBox(element: Element, { x, y, width, height }: Box): void {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    x,
    y,
    width,
    height,
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    toJSON: () => ({}),
  });
}

/** Waits for floating-ui to place `panel` with its top-left corner at (`x`, `y`). */
export async function expectPanelAt(panel: HTMLElement, x: number, y: number): Promise<void> {
  await waitFor(() =>
    expect(panel).toHaveStyle({ position: 'fixed', transform: `translate(${x}px, ${y}px)` }),
  );
}
