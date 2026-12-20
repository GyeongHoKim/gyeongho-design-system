import { autoUpdate, computePosition, flip, offset, shift, size } from '@floating-ui/dom';
import { tokens } from '@ghds/tokens';
import { toPx } from './units.js';

export interface AnchorPanelOptions {
  /** Gap between the reference and the panel, in px. */
  offset: number;
  /**
   * Make the panel at least as wide as the reference and no taller than the
   * room left in the viewport, as a listbox under its field should be.
   */
  matchReferenceWidth?: boolean;
  /** Runs after each move, for panels that redraw their sketch to the new box. */
  onPositioned?: () => void;
}

/**
 * Hang a panel below `reference` (`bottom-start`), flipping it above and
 * shifting it inside the viewport when it would overflow, and keep it there
 * while the page scrolls or resizes. The viewport padding is `sys.spacing.sm`.
 *
 * Returns the cleanup function that stops tracking.
 */
export function anchorPanel(
  reference: HTMLElement,
  panel: HTMLElement,
  { offset: gap, matchReferenceWidth = false, onPositioned }: AnchorPanelOptions,
): () => void {
  const padding = toPx(tokens.sys.spacing.sm);
  const middleware = [offset(gap), flip(), shift({ padding })];
  if (matchReferenceWidth) {
    middleware.push(
      size({
        padding,
        apply: ({ rects, availableHeight }) => {
          Object.assign(panel.style, {
            minWidth: `${rects.reference.width}px`,
            maxHeight: `${availableHeight}px`,
          });
        },
      }),
    );
  }
  return autoUpdate(reference, panel, () => {
    computePosition(reference, panel, {
      strategy: 'fixed',
      placement: 'bottom-start',
      middleware,
    }).then(({ x, y }) => {
      // The fixed strategy gives viewport coordinates, which only a fixed panel can use.
      Object.assign(panel.style, { position: 'fixed', left: `${x}px`, top: `${y}px` });
      onPositioned?.();
    });
  });
}

/** {@link anchorPanel} with the menu panel gap, for `gh-menu` and `gh-nav-menu`. */
export function anchorMenuPanel(trigger: HTMLElement, panel: HTMLElement): () => void {
  return anchorPanel(trigger, panel, { offset: toPx(tokens.comp.menu.panel.offset) });
}
