import type { Placement } from '@floating-ui/react-dom';
import { tokens } from '@ghds/tokens';
import {
  type CSSProperties,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useId,
} from 'react';
import { useAnchoredFloating } from '../hooks/useAnchoredFloating.js';
import { useDelayedOpen } from '../hooks/useDelayedOpen.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { useSketch } from '../hooks/useSketch.js';
import { cloneTrigger } from '../lib/cloneTrigger.js';
import { cssVars } from '../lib/cssVars.js';
import { elementRef } from '../lib/elementRef.js';
import { SKETCH_INSET, SKETCH_STROKE_WIDTH } from '../lib/sketchStroke.js';
import { SketchSurface, sketchHostStyle } from './SketchSurface.js';

export interface HoverCardProps {
  /** The element that reveals the card on hover / focus. */
  trigger: ReactElement;
  /** Card content. */
  children: ReactNode;
  /** Delay (ms) before opening on hover. Defaults to the `normal` duration. */
  openDelay?: number;
  /** Delay (ms) before closing after leaving. Defaults to the `normal` duration. */
  closeDelay?: number;
  /** Preferred placement. Defaults to `'bottom'`. */
  placement?: Placement;
}

const hoverCard = tokens.comp.hoverCard;
const c = cssVars.comp.hoverCard;
const DEFAULT_DELAY = Number.parseFloat(tokens.sys.animation.duration.normal);

/**
 * A hand-drawn hover card: a non-modal floating panel that opens when the
 * trigger is hovered (after `openDelay`) or focused, and closes after
 * `closeDelay` once the pointer leaves both the trigger and the card. The
 * trigger is linked to the card via `aria-describedby`. Positioned with
 * `@floating-ui/react-dom`; colours and sketch parameters come from
 * `@ghds/tokens` (`comp.hoverCard.*`).
 */
export function HoverCard({
  trigger,
  children,
  openDelay = DEFAULT_DELAY,
  closeDelay = DEFAULT_DELAY,
  placement = 'bottom',
}: HoverCardProps) {
  const cardId = useId();
  const { open, setOpenNow, openAfter, closeAfter, cancel } = useDelayedOpen();

  const { refs, floatingStyles } = useAnchoredFloating({
    open,
    placement,
    offset: hoverCard.offset,
  });

  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLDivElement>({
    fillStyle: 'solid',
    roughness: hoverCard.sketch.roughness,
    bowing: hoverCard.sketch.bowing,
    inset: SKETCH_INSET,
  });

  const scheduleClose = () => closeAfter(closeDelay);

  const triggerRef = useMergedRefs(refs.setReference, elementRef(trigger));
  const floatingRef = useMergedRefs(refs.setFloating, sketchRef);

  if (!isValidElement(trigger)) {
    throw new Error('HoverCard expects a single React element as `trigger`');
  }

  const renderedTrigger = cloneTrigger(trigger, {
    ref: triggerRef,
    attrs: open ? { 'aria-describedby': cardId } : undefined,
    handlers: {
      onMouseEnter: () => openAfter(openDelay),
      onMouseLeave: scheduleClose,
      onFocus: () => setOpenNow(true),
      onBlur: scheduleClose,
    },
  });

  const cardStyle: CSSProperties = {
    ...sketchHostStyle,
    ...floatingStyles,
    display: open ? 'block' : 'none',
    zIndex: tokens.sys.zIndex.overlay,
    boxSizing: 'border-box',
    minWidth: hoverCard.minWidth,
    maxWidth: '20rem',
    padding: `${hoverCard.padding.vertical} ${hoverCard.padding.horizontal}`,
    color: c.text,
    fontFamily: tokens.sys.typography.body.fontFamily,
    fontSize: tokens.sys.typography.body.fontSize,
    lineHeight: String(tokens.sys.typography.body.lineHeight),
  };

  return (
    <>
      {renderedTrigger}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: pointer handlers only keep the non-modal card open while hovered; it holds no interactive role of its own */}
      <div
        ref={floatingRef}
        id={cardId}
        style={cardStyle}
        onMouseEnter={cancel}
        onMouseLeave={scheduleClose}
      >
        {open && (
          <SketchSurface
            drawable={drawable}
            width={size.width}
            height={size.height}
            strokeColor={c.stroke}
            strokeWidth={SKETCH_STROKE_WIDTH}
            fillColor={c.bg}
            fillRendering="fill"
            shadowColor={c.stroke}
          />
        )}
        <div style={{ position: 'relative' }}>{children}</div>
      </div>
    </>
  );
}
