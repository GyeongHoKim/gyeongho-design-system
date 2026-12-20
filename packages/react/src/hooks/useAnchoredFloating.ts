import {
  autoUpdate,
  flip,
  type Placement,
  shift,
  size,
  useFloating,
  offset as withOffset,
} from '@floating-ui/react-dom';
import { tokens } from '@ghds/tokens';
import { type RefObject, useEffect } from 'react';
import { toPx } from '../lib/units.js';

type Floating = ReturnType<typeof useFloating>;

export interface AnchoredFloatingOptions {
  open: boolean;
  /** Defaults to `'bottom-start'`. */
  placement?: Placement;
  /** Gap between anchor and panel: a token length such as `tokens.sys.spacing.xs`. */
  offset?: string;
  /**
   * Makes the panel at least as wide as its anchor and caps its height at the
   * room left on its side, for a list of options under a field.
   */
  fitToAnchor?: boolean;
}

/**
 * Places a `position: fixed` panel next to its anchor. The panel flips to the
 * other side or shifts along it to stay `sys.spacing.sm` inside the viewport.
 */
export function useAnchoredFloating({
  open,
  placement = 'bottom-start',
  offset,
  fitToAnchor = false,
}: AnchoredFloatingOptions): Floating {
  const viewportPadding = toPx(tokens.sys.spacing.sm);
  return useFloating({
    open,
    placement,
    strategy: 'fixed',
    // Most panels stay mounted while closed, hidden with `display: none`.
    // Without the `open` check, autoUpdate would listen to every scroll and
    // resize for as long as the panel is mounted.
    whileElementsMounted: open ? autoUpdate : undefined,
    middleware: [
      offset !== undefined && withOffset(toPx(offset)),
      flip(),
      shift({ padding: viewportPadding }),
      fitToAnchor &&
        size({
          padding: viewportPadding,
          apply({ rects, availableHeight, elements }) {
            Object.assign(elements.floating.style, {
              minWidth: `${rects.reference.width}px`,
              maxHeight: `${availableHeight}px`,
            });
          },
        }),
    ],
  });
}

/**
 * Anchors a panel that several triggers share to the one at `openIndex`.
 */
export function useAnchorToOpenTrigger(
  setReference: Floating['refs']['setReference'],
  triggersRef: RefObject<(HTMLElement | null)[]>,
  openIndex: number | null,
): void {
  useEffect(() => {
    if (openIndex !== null) {
      setReference(triggersRef.current[openIndex] ?? null);
    }
  }, [openIndex, setReference, triggersRef]);
}
