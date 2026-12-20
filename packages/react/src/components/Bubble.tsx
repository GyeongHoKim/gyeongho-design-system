import { tokens } from '@ghds/tokens';
import { type CSSProperties, forwardRef, type HTMLAttributes } from 'react';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { cssVars } from '../lib/cssVars.js';
import { onFillStyle } from '../lib/forcedColors.js';
import { textStyle } from '../lib/typography.js';
import { SketchSurface, sketchHostStyle } from '../sketch/SketchSurface.js';
import { SKETCH_INSET, SKETCH_STROKE_WIDTH } from '../sketch/sketchStroke.js';
import { useSketch } from '../sketch/useSketch.js';

/** Who sent the message a {@link Bubble} holds. */
export type BubbleVariant = 'received' | 'sent';

export interface BubbleProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * `'received'` (default) is a muted incoming bubble; `'sent'` is a filled
   * outgoing bubble in the primary colour.
   */
  variant?: BubbleVariant;
}

const bubble = tokens.comp.bubble;
const c = cssVars.comp.bubble;

/**
 * A hand-drawn chat bubble. The sketchy rounded box (outline + fill) comes from
 * `@ghds/sketch-core`. Styled by the `comp.bubble.*` tokens. Alignment within a
 * conversation is the caller's concern (see {@link Message}); the bubble only
 * paints itself.
 */
export const Bubble = forwardRef<HTMLDivElement, BubbleProps>(function Bubble(
  { variant = 'received', children, style, ...rest },
  forwardedRef,
) {
  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLDivElement>({
    fillStyle: 'solid',
    roughness: bubble.sketch.roughness,
    bowing: bubble.sketch.bowing,
    inset: SKETCH_INSET,
  });

  const ref = useMergedRefs(sketchRef, forwardedRef);

  const rootStyle: CSSProperties = {
    ...sketchHostStyle,
    display: 'inline-block',
    boxSizing: 'border-box',
    maxWidth: '100%',
    padding: `${bubble.padding.vertical} ${bubble.padding.horizontal}`,
    color: c.text[variant],
    ...(variant === 'sent' ? onFillStyle : {}),
    ...textStyle('body', { weight: true }),
    ...style,
  };

  return (
    <div ref={ref} style={rootStyle} {...rest}>
      <SketchSurface
        drawable={drawable}
        width={size.width}
        height={size.height}
        strokeColor={c.stroke[variant]}
        strokeWidth={SKETCH_STROKE_WIDTH}
        fillColor={c.bg[variant]}
        fillRendering="fill"
        placeholderRadius={0}
      />
      <span style={{ position: 'relative' }}>{children}</span>
    </div>
  );
});
