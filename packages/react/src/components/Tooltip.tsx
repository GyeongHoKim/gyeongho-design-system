import { tokens } from '@ghds/tokens';
import {
  type CSSProperties,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useId,
  useRef,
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

export interface TooltipProps {
  /** Tooltip text/content. */
  content: ReactNode;
  /** The single trigger element the tooltip describes. */
  children: ReactElement;
  /** Delay (ms) before showing on hover. Defaults to the `slow` motion duration. */
  delay?: number;
}

const tooltip = tokens.comp.tooltip;
const c = cssVars.comp.tooltip;
/** Default hover-show delay, sourced from the motion scale. */
const DEFAULT_DELAY = Number.parseFloat(tokens.sys.animation.duration.slow);

/**
 * A hand-drawn tooltip. Wraps a single trigger element and shows a sketchy
 * bubble (`@ghds/sketch-core`) on hover (after `delay`) or focus, hiding on
 * leave / blur / Escape. The trigger is linked to the bubble via
 * `aria-describedby`; the bubble is `role="tooltip"`. Positioned with
 * `@floating-ui/react-dom` (`position: fixed`). Colours, padding, and sketch
 * parameters come from `@ghds/tokens` (`comp.tooltip.*`).
 */
export function Tooltip({ content, children, delay = DEFAULT_DELAY }: TooltipProps) {
  const tooltipId = useId();
  const { open, setOpenNow, openAfter } = useDelayedOpen();
  // The WAI-ARIA tooltip pattern keeps the tooltip up while its trigger has
  // keyboard focus, so a mouse-leave then must not hide it.
  const focusedRef = useRef(false);

  const { refs, floatingStyles } = useAnchoredFloating({
    open,
    placement: 'top',
    offset: tooltip.offset,
  });

  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLDivElement>({
    fillStyle: 'solid',
    roughness: tooltip.sketch.roughness,
    bowing: tooltip.sketch.bowing,
    inset: SKETCH_INSET,
  });

  const triggerRef = useMergedRefs(refs.setReference, elementRef(children));
  const floatingRef = useMergedRefs(refs.setFloating, sketchRef);

  if (!isValidElement(children)) {
    throw new Error('Tooltip expects a single React element child');
  }

  const hide = () => setOpenNow(false);
  const trigger = cloneTrigger(children, {
    ref: triggerRef,
    attrs: open ? { 'aria-describedby': tooltipId } : undefined,
    handlers: {
      onMouseEnter: () => openAfter(delay),
      onMouseLeave: () => {
        if (!focusedRef.current) {
          hide();
        }
      },
      onFocus: () => {
        focusedRef.current = true;
        setOpenNow(true);
      },
      onBlur: () => {
        focusedRef.current = false;
        hide();
      },
      onKeyDown: (event) => {
        if (event.key === 'Escape') {
          hide();
        }
      },
    },
  });

  const bubbleStyle: CSSProperties = {
    ...sketchHostStyle,
    ...floatingStyles,
    zIndex: tokens.sys.zIndex.tooltip,
    display: open ? 'block' : 'none',
    boxSizing: 'border-box',
    maxWidth: '16rem',
    padding: `${tooltip.padding.vertical} ${tooltip.padding.horizontal}`,
    color: c.text,
    fontFamily: tokens.sys.typography.caption.fontFamily,
    fontSize: tokens.sys.typography.caption.fontSize,
    lineHeight: String(tokens.sys.typography.caption.lineHeight),
    pointerEvents: 'none',
  };

  return (
    <>
      {trigger}
      <div ref={floatingRef} id={tooltipId} role="tooltip" style={bubbleStyle}>
        {open && (
          <SketchSurface
            drawable={drawable}
            width={size.width}
            height={size.height}
            strokeColor={c.stroke}
            strokeWidth={SKETCH_STROKE_WIDTH}
            fillColor={c.bg}
            fillRendering="fill"
          />
        )}
        <span style={{ position: 'relative' }}>{content}</span>
      </div>
    </>
  );
}
