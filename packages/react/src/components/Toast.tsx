import type { IconName } from '@ghds/icons';
import { tokens } from '@ghds/tokens';
import {
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { useSketch } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import { toPx } from '../lib/units.js';
import { Icon } from './Icon.js';
import { SketchSurface, sketchHostStyle } from './SketchSurface.js';

/** Severity of a {@link Toast}. */
export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

/** Where the {@link Toaster} viewport is anchored. */
export type ToasterPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

const toast_ = tokens.comp.toast;
const c = cssVars.comp.toast;
const STROKE_WIDTH = toPx(tokens.sys.border.width.default);
const INSET = STROKE_WIDTH;
const DEFAULT_DURATION = 5000;

const ICON: Record<ToastVariant, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'warning',
};

// ---------------------------------------------------------------------------
// Store — a tiny module-level notification store the `toast()` API writes to
// and every mounted `Toaster` subscribes to (react-hot-toast / sonner shape).
// ---------------------------------------------------------------------------

/** A queued notification. */
export interface ToastRecord {
  readonly id: string;
  readonly message: ReactNode;
  readonly title?: ReactNode;
  readonly variant: ToastVariant;
  /** Auto-dismiss after this many ms; `0` to persist. */
  readonly duration: number;
}

/** Options for the imperative `toast()` API. */
export interface ToastOptions {
  title?: ReactNode;
  variant?: ToastVariant;
  /** Auto-dismiss delay in ms; `0` to persist. Defaults to 5000. */
  duration?: number;
}

let records: ToastRecord[] = [];
const listeners = new Set<() => void>();
let counter = 0;

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ToastRecord[] {
  return records;
}

const EMPTY: ToastRecord[] = [];
function getServerSnapshot(): ToastRecord[] {
  return EMPTY;
}

// The page element that lost the focus last, read from the composed path: a
// focus event's `relatedTarget` is retargeted to the host of a shadow root.
// Tracked from the first toast on, so it is known before any toast renders
// (an action with autoFocus can take the focus as the Toaster mounts).
// Held weakly, so a page subtree removed after its last blur can be freed.
let lastBlurred: WeakRef<HTMLElement | SVGElement> | null = null;
let trackingFocus = false;

function trackFocus(): void {
  if (trackingFocus || typeof document === 'undefined') {
    return;
  }
  trackingFocus = true;
  document.addEventListener(
    'focusout',
    (event) => {
      const node = event.composedPath()[0];
      if (isFocusable(node) && node.isConnected) {
        lastBlurred = new WeakRef(node);
      }
    },
    true,
  );
}

function addToast(message: ReactNode, options: ToastOptions = {}): string {
  trackFocus();
  counter += 1;
  const id = `toast-${counter}`;
  records = [
    ...records,
    {
      id,
      message,
      title: options.title,
      variant: options.variant ?? 'info',
      duration: options.duration ?? DEFAULT_DURATION,
    },
  ];
  emit();
  return id;
}

function dismissToast(id: string): void {
  records = records.filter((record) => record.id !== id);
  emit();
}

interface ToastFn {
  (message: ReactNode, options?: ToastOptions): string;
  success: (message: ReactNode, options?: Omit<ToastOptions, 'variant'>) => string;
  error: (message: ReactNode, options?: Omit<ToastOptions, 'variant'>) => string;
  warning: (message: ReactNode, options?: Omit<ToastOptions, 'variant'>) => string;
  info: (message: ReactNode, options?: Omit<ToastOptions, 'variant'>) => string;
  dismiss: (id: string) => void;
}

/**
 * Imperative notification API. Call `toast('Saved')` (or `toast.success(...)`,
 * `toast.error(...)`, `toast.warning(...)`, `toast.info(...)`) to enqueue a
 * notification; each returns an id you can pass to `toast.dismiss(id)`. A
 * {@link Toaster} must be mounted somewhere in the tree to render them.
 */
export const toast: ToastFn = Object.assign(
  (message: ReactNode, options?: ToastOptions) => addToast(message, options),
  {
    success: (message: ReactNode, options?: Omit<ToastOptions, 'variant'>) =>
      addToast(message, { ...options, variant: 'success' }),
    error: (message: ReactNode, options?: Omit<ToastOptions, 'variant'>) =>
      addToast(message, { ...options, variant: 'danger' }),
    warning: (message: ReactNode, options?: Omit<ToastOptions, 'variant'>) =>
      addToast(message, { ...options, variant: 'warning' }),
    info: (message: ReactNode, options?: Omit<ToastOptions, 'variant'>) =>
      addToast(message, { ...options, variant: 'info' }),
    dismiss: (id: string) => dismissToast(id),
  },
);

// ---------------------------------------------------------------------------
// Presentational Toast — renders a single notification card.
// ---------------------------------------------------------------------------

export interface ToastProps {
  /** Severity. Defaults to `'info'`. */
  variant?: ToastVariant;
  /** Optional bold title. */
  title?: ReactNode;
  /** Message body. */
  children?: ReactNode;
  /** Called when the close button is pressed. */
  onDismiss?: () => void;
}

/**
 * A hand-drawn toast card: a sketchy, elevated box (`@ghds/sketch-core`) with a
 * severity icon, an optional title, a message and a dismiss button. This is the
 * presentational unit rendered by {@link Toaster} for each notification; use the
 * imperative {@link toast} API to enqueue them. `danger` uses `role="alert"`
 * (assertive); the rest use `role="status"` (polite). Colours and sketch
 * parameters come from `@ghds/tokens` (`comp.toast.*`).
 */
export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  { variant = 'info', title, children, onDismiss },
  forwardedRef,
) {
  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLDivElement>({
    fillStyle: 'solid',
    roughness: toast_.sketch.roughness,
    bowing: toast_.sketch.bowing,
    inset: INSET,
  });
  const ref = useMergedRefs(sketchRef, forwardedRef);

  const rootStyle: CSSProperties = {
    ...sketchHostStyle,
    position: 'relative',
    display: 'flex',
    alignItems: 'flex-start',
    gap: toast_.gap,
    boxSizing: 'border-box',
    width: '20rem',
    maxWidth: '90vw',
    padding: toast_.padding,
    color: c.text.body,
    fontFamily: tokens.sys.typography.body.fontFamily,
    fontSize: tokens.sys.typography.body.fontSize,
    lineHeight: String(tokens.sys.typography.body.lineHeight),
  };

  return (
    <div
      ref={ref}
      role={variant === 'danger' ? 'alert' : 'status'}
      aria-live={variant === 'danger' ? 'assertive' : 'polite'}
      style={rootStyle}
    >
      <SketchSurface
        drawable={drawable}
        width={size.width}
        height={size.height}
        strokeColor={c.stroke[variant]}
        strokeWidth={STROKE_WIDTH}
        fillColor={c.bg}
        fillRendering="fill"
        shadowColor={c.stroke[variant]}
      />
      <span style={{ position: 'relative', display: 'inline-flex', color: c.icon[variant] }}>
        <Icon name={ICON[variant]} size="sm" />
      </span>
      <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
        {title !== undefined && (
          <div style={{ color: c.text.title, fontWeight: tokens.sys.typography.label.fontWeight }}>
            {title}
          </div>
        )}
        {children !== undefined && <div>{children}</div>}
      </div>
      {onDismiss !== undefined && (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          style={{
            position: 'relative',
            display: 'inline-flex',
            padding: 0,
            border: 'none',
            background: 'transparent',
            color: c.text.body,
            cursor: 'pointer',
          }}
        >
          <Icon name="close" size="sm" />
        </button>
      )}
    </div>
  );
});

// ---------------------------------------------------------------------------
// Toaster — the portal viewport that renders and auto-dismisses queued toasts.
// ---------------------------------------------------------------------------

export interface ToasterProps {
  /** Viewport anchor. Defaults to `'bottom-right'`. */
  position?: ToasterPosition;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function ToasterItem({ record }: { record: ToastRecord }) {
  const [entered, setEntered] = useState(false);
  const reduced = useRef(prefersReducedMotion());

  useEffect(() => {
    // Flip to the entered state after mount so the transition runs from the
    // initial (offset/transparent) style. Reduced motion skips the transition.
    setEntered(true);
  }, []);

  useEffect(() => {
    if (record.duration <= 0) {
      return;
    }
    const timer = setTimeout(() => dismissToast(record.id), record.duration);
    return () => clearTimeout(timer);
  }, [record.id, record.duration]);

  const wrapperStyle: CSSProperties = {
    opacity: entered ? 1 : 0,
    transform: entered ? 'translateY(0)' : 'translateY(0.5rem)',
    transition: reduced.current
      ? undefined
      : `opacity ${tokens.sys.animation.duration.normal} ${tokens.sys.animation.easing.enter}, transform ${tokens.sys.animation.duration.normal} ${tokens.sys.animation.easing.enter}`,
  };

  return (
    <div style={wrapperStyle}>
      <Toast
        variant={record.variant}
        title={record.title}
        onDismiss={() => dismissToast(record.id)}
      >
        {record.message}
      </Toast>
    </div>
  );
}

// A layout effect on the client; on the server, where it would only warn
// (React 18), a plain effect that never runs.
const useClientLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Whether `node` is an element that can take the focus. Reads the node type
 * rather than use `instanceof`, which fails for a node from another window.
 */
function isFocusable(node: unknown): node is HTMLElement | SVGElement {
  return (
    typeof node === 'object' &&
    node !== null &&
    (node as Node).nodeType === Node.ELEMENT_NODE &&
    typeof (node as Partial<HTMLElement>).focus === 'function'
  );
}

function viewportStyle(position: ToasterPosition): CSSProperties {
  const [vertical, horizontal] = position.split('-') as [
    'top' | 'bottom',
    'left' | 'center' | 'right',
  ];
  const align =
    horizontal === 'left' ? 'flex-start' : horizontal === 'right' ? 'flex-end' : 'center';
  return {
    position: 'fixed',
    zIndex: toast_.zIndex,
    display: 'flex',
    flexDirection: vertical === 'top' ? 'column' : 'column-reverse',
    alignItems: align,
    gap: toast_.gap,
    padding: tokens.sys.spacing.lg,
    pointerEvents: 'none',
    [vertical]: 0,
    left: horizontal === 'left' || horizontal === 'center' ? 0 : undefined,
    right: horizontal === 'right' || horizontal === 'center' ? 0 : undefined,
  };
}

/**
 * The notification viewport. Mount one {@link Toaster} near the root; it renders
 * (through a portal) every toast enqueued via the imperative {@link toast} API,
 * stacking them at `position` and auto-dismissing each after its duration. Enter
 * motion respects `prefers-reduced-motion`.
 */
export function Toaster({ position = 'bottom-right' }: ToasterProps) {
  const toasts = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const viewportRef = useRef<HTMLDivElement>(null);
  const inViewport = (node: EventTarget | null) =>
    node instanceof Node && (viewportRef.current?.contains(node) ?? false);
  // Where the focus came from when it entered the toasts.
  // Held weakly: the user may leave the toasts and that screen may unmount.
  const returnTo = useRef<WeakRef<HTMLElement | SVGElement> | null>(null);
  // A toast row whose layout effect cleanup ran while the focus was in it.
  const rowWithFocus = useRef<HTMLElement | null>(null);
  // Set while the whole Toaster is hidden (an Activity) or unmounted. React
  // runs a parent's layout effect cleanup before its children's, so the rows'
  // cleanups that follow see it, and a hidden row is not taken for a removed
  // one when its toast later expires.
  const hidden = useRef(false);
  useClientLayoutEffect(() => {
    hidden.current = false;
    return () => {
      hidden.current = true;
    };
  }, []);
  useEffect(trackFocus, []);

  // When the toast that has the focus goes away, its removed button takes the
  // focus with it to `body`; send it back to where it came from (GHD-126).
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after every change to the toasts.
  useEffect(() => {
    const row = rowWithFocus.current;
    rowWithFocus.current = null;
    // The cleanup also runs when an Activity hides the row, which stays in the
    // document: only a removed row counts.
    if (row === null || row.isConnected) {
      return;
    }
    const target = returnTo.current?.deref();
    const active = document.activeElement;
    // The focus moved to another toast in the same commit (an action with
    // autoFocus): keep the place to return to for when that one goes.
    if (active?.isConnected && inViewport(active)) {
      return;
    }
    returnTo.current = null;
    // The focus may have moved on in the same commit (an input's autoFocus).
    const lost = active === null || active === document.body || !active.isConnected;
    if (lost && target?.isConnected) {
      target.focus();
    }
  }, [toasts]);

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      ref={viewportRef}
      style={viewportStyle(position)}
      // Capture, so a toast action that stops its focus events cannot hide them.
      onFocusCapture={(event) => {
        const from = event.relatedTarget;
        // `currentTarget`, not the ref: an action's autoFocus as the Toaster
        // first mounts runs before React attaches the ref.
        const fromToast = from instanceof Node && event.currentTarget.contains(from);
        // From the page; not from another toast, and not as a focused toast
        // goes in this commit (an action's autoFocus), whose focus comes from
        // its removed button or from nowhere.
        const handoff =
          (from === null && rowWithFocus.current !== null) ||
          (from instanceof Node && !from.isConnected);
        if (!fromToast && !handoff) {
          returnTo.current = from === null ? null : lastBlurred;
        }
      }}
    >
      {toasts.map((record) => (
        <ToasterRow
          key={record.id}
          record={record}
          onRemovedWithFocus={(row) => {
            if (!hidden.current) {
              rowWithFocus.current = row;
            }
          }}
        />
      ))}
    </div>,
    document.body,
  );
}

/**
 * One toast in the viewport. React runs a removed row's layout effect cleanup
 * before it takes the row out of the document (a React 18 legacy root too), so
 * the cleanup can tell whether the focus is still in the row as it goes: not
 * after the user left it, and not for an action that went away earlier. Seen
 * from the document, a web component action counts as its host.
 */
function ToasterRow({
  record,
  onRemovedWithFocus,
}: {
  record: ToastRecord;
  onRemovedWithFocus: (row: HTMLElement) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const onRemoved = useRef(onRemovedWithFocus);
  onRemoved.current = onRemovedWithFocus;
  useLayoutEffect(() => {
    const row = rowRef.current;
    return () => {
      if (row?.contains(row.ownerDocument.activeElement)) {
        onRemoved.current(row);
      }
    };
  }, []);
  return (
    <div ref={rowRef} style={{ pointerEvents: 'auto' }}>
      <ToasterItem record={record} />
    </div>
  );
}
