import { tokens } from '@ghds/tokens';
import { type CSSProperties, type ReactNode, useId } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../hooks/useFocusTrap.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { useSketch } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import { MODAL_MAX_HEIGHT } from '../lib/modalSize.js';
import { SKETCH_INSET, SKETCH_STROKE_WIDTH } from '../lib/sketchStroke.js';
import { SketchSurface, sketchHostStyle } from './SketchSurface.js';

export interface ModalProps {
  /** Whether the dialog is shown. */
  open: boolean;
  /** Called when the user requests to close (scrim click, Escape). */
  onClose: () => void;
  /** Accessible title, rendered as a heading and wired to `aria-labelledby`. */
  title?: string;
  /** Accessible name for a dialog without a `title`. A `title` wins, as it is what people see. */
  'aria-label'?: string;
  /** Dialog body. */
  children?: ReactNode;
  /** Close when the scrim is clicked. Defaults to `true`. */
  closeOnScrimClick?: boolean;
}

const modal = tokens.comp.modal;
const c = cssVars.comp.modal;

/**
 * A hand-drawn modal dialog. Renders through a portal on `document.body` with a
 * scrim, a sketchy panel (`@ghds/sketch-core`), `role="dialog"` +
 * `aria-modal="true"`, focus trapping, focus restoration, Escape-to-close and
 * body scroll lock (see {@link useFocusTrap}). Colours and sketch parameters
 * come from `@ghds/tokens` (`comp.modal.*`).
 */
export function Modal({
  open,
  onClose,
  title,
  'aria-label': ariaLabel,
  children,
  closeOnScrimClick = true,
}: ModalProps) {
  const titleId = useId();
  const { containerRef, onKeyDown } = useFocusTrap<HTMLDivElement>(open, onClose);

  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLDivElement>({
    fillStyle: 'solid',
    roughness: modal.sketch.roughness,
    bowing: modal.sketch.bowing,
    inset: SKETCH_INSET,
  });
  const panelRef = useMergedRefs(containerRef, sketchRef);

  if (!open) {
    return null;
  }

  const overlayStyle: CSSProperties = {
    position: 'fixed',
    inset: 0,
    zIndex: modal.zIndex,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: tokens.sys.spacing.lg,
  };

  const scrimStyle: CSSProperties = {
    position: 'absolute',
    inset: 0,
    background: c.scrim.color,
    opacity: modal.scrim.opacity,
  };

  const panelStyle: CSSProperties = {
    ...sketchHostStyle,
    position: 'relative',
    boxSizing: 'border-box',
    maxWidth: '32rem',
    width: '100%',
    maxHeight: MODAL_MAX_HEIGHT,
    overflow: 'auto',
    padding: modal.panel.padding,
    color: c.text.body,
    fontFamily: tokens.sys.typography.body.fontFamily,
    fontSize: tokens.sys.typography.body.fontSize,
    lineHeight: String(tokens.sys.typography.body.lineHeight),
  };

  const titleStyle: CSSProperties = {
    position: 'relative',
    margin: `0 0 ${modal.panel.gap}`,
    color: c.text.title,
    fontFamily: tokens.sys.typography.title.fontFamily,
    fontSize: tokens.sys.typography.title.fontSize,
    fontWeight: tokens.sys.typography.title.fontWeight,
    lineHeight: String(tokens.sys.typography.title.lineHeight),
  };

  return createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: keydown here only traps Tab / forwards Escape for the dialog; the dialog itself owns focus
    <div style={overlayStyle} onKeyDown={onKeyDown}>
      <div
        style={scrimStyle}
        aria-hidden="true"
        onClick={closeOnScrimClick ? onClose : undefined}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title ? undefined : ariaLabel}
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        style={panelStyle}
      >
        <SketchSurface
          drawable={drawable}
          width={size.width}
          height={size.height}
          strokeColor={c.panel.stroke}
          strokeWidth={SKETCH_STROKE_WIDTH}
          fillColor={c.panel.bg}
          fillRendering="fill"
        />
        {title && (
          <h2 id={titleId} style={titleStyle}>
            {title}
          </h2>
        )}
        <div style={{ position: 'relative' }}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
