import type { IconName } from '@ghds/icons';
import { useTheme } from '@shopify/restyle';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, Text, TextColorReset } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';
import { Icon } from './Icon.js';

/** Severity of a toast. */
export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

/** A live toast tracked by the notification system. */
export interface ToastRecord {
  /** Stable id (used with {@link dismiss}). */
  id: string;
  variant: ToastVariant;
  title?: string;
  description?: string;
  /** Auto-dismiss delay in ms; `0` persists until dismissed. */
  duration: number;
}

/** Options accepted by {@link toast} and its variant helpers. */
export interface ToastOptions {
  title?: string;
  description?: string;
  variant?: ToastVariant;
  /** Auto-dismiss delay in ms; `0` persists. Defaults to 5000. */
  duration?: number;
}

const DEFAULT_DURATION = 5000;

const ICON: Record<ToastVariant, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'warning',
};

type ColorKey = keyof Theme['colors'];

const STROKE: Record<ToastVariant, ColorKey> = {
  info: 'toastStrokeInfo',
  success: 'toastStrokeSuccess',
  warning: 'toastStrokeWarning',
  danger: 'toastStrokeDanger',
};

// ---------------------------------------------------------------------------
// Module-level store: a tiny emitter that any `Toaster` mounted in the tree
// subscribes to, and the imperative `toast()` API writes to. This decouples
// firing a toast from rendering it — callers never need a ref to the viewport.
// ---------------------------------------------------------------------------

type Listener = (toasts: ToastRecord[]) => void;

let queue: ToastRecord[] = [];
const listeners = new Set<Listener>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let counter = 0;

function emit(): void {
  for (const listener of listeners) {
    listener(queue);
  }
}

/** Subscribe to store changes; immediately receives the current toasts. */
export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(queue);
  return () => {
    listeners.delete(listener);
  };
}

/** Remove a toast by id. */
export function dismiss(id: string): void {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  queue = queue.filter((toast) => toast.id !== id);
  emit();
}

/** Remove every toast. */
export function dismissAll(): void {
  for (const timer of timers.values()) {
    clearTimeout(timer);
  }
  timers.clear();
  queue = [];
  emit();
}

function normalize(input: string | ToastOptions): ToastOptions {
  return typeof input === 'string' ? { title: input } : input;
}

function push(options: ToastOptions): string {
  counter += 1;
  const id = `toast-${counter}`;
  const duration = options.duration ?? DEFAULT_DURATION;
  const record: ToastRecord = {
    id,
    variant: options.variant ?? 'info',
    title: options.title,
    description: options.description,
    duration,
  };
  queue = [...queue, record];
  emit();
  if (duration > 0) {
    timers.set(
      id,
      setTimeout(() => dismiss(id), duration),
    );
  }
  return id;
}

interface ToastApi {
  (input: string | ToastOptions): string;
  success: (input: string | ToastOptions) => string;
  error: (input: string | ToastOptions) => string;
  warning: (input: string | ToastOptions) => string;
  info: (input: string | ToastOptions) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

/**
 * Imperative toast API. Call `toast('Saved')` or `toast.success({ title, description })`
 * from anywhere; a mounted {@link Toaster} renders the result. Returns the new
 * toast's id (pass it to `toast.dismiss`). This is the breaking replacement for
 * the old single controlled `<Toast open …>`.
 */
export const toast: ToastApi = Object.assign(
  (input: string | ToastOptions): string => push(normalize(input)),
  {
    success: (input: string | ToastOptions): string =>
      push({ ...normalize(input), variant: 'success' }),
    error: (input: string | ToastOptions): string =>
      push({ ...normalize(input), variant: 'danger' }),
    warning: (input: string | ToastOptions): string =>
      push({ ...normalize(input), variant: 'warning' }),
    info: (input: string | ToastOptions): string => push({ ...normalize(input), variant: 'info' }),
    dismiss,
    dismissAll,
  },
);

/** Props for the per-item {@link Toast} visual. */
export interface ToastProps {
  variant?: ToastVariant;
  title?: string;
  description?: string;
  /** Called when the close button is pressed. */
  onDismiss?: () => void;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * The per-item toast visual: a hand-drawn card with a variant icon, title/body
 * and a close button. It is presentational only — the {@link Toaster} owns the
 * queue, positioning and auto-dismiss. `danger` uses `role="alert"`; the rest
 * `role="status"`. Token-driven (`comp.toast.*`).
 */
export function Toast({ variant = 'info', title, description, onDismiss, testID }: ToastProps) {
  const theme = useTheme<Theme>();
  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.toastSketch.roughness,
    bowing: theme.toastSketch.bowing,
  });
  const strokeHex = theme.colors[STROKE[variant]];

  return (
    <Box
      onLayout={onLayout}
      flexDirection="row"
      alignItems="flex-start"
      padding="md"
      backgroundColor="toastBg"
      role={variant === 'danger' ? 'alert' : 'status'}
      accessibilityLiveRegion={variant === 'danger' ? 'assertive' : 'polite'}
      testID={testID}
      style={{ gap: theme.spacing.sm, maxWidth: 384, width: '100%' }}
    >
      <SketchBackground
        drawable={drawable}
        size={size}
        strokeColor={strokeHex}
        strokeWidth={theme.borderWidths.default}
      />
      <Icon name={ICON[variant]} size="sm" color={strokeHex} />
      <Box flex={1}>
        {title !== undefined && (
          <Text variant="label" color="toastTextTitle">
            {title}
          </Text>
        )}
        {description !== undefined && (
          <Text variant="body" color="toastTextBody">
            {description}
          </Text>
        )}
      </Box>
      {onDismiss && (
        <Pressable onPress={onDismiss} accessibilityRole="button" accessibilityLabel="Dismiss">
          <Icon name="close" size="sm" color={theme.colors.toastTextBody} />
        </Pressable>
      )}
    </Box>
  );
}

/** Props for {@link Toaster}. */
export interface ToasterProps {
  /** Edge to anchor the stack to. Defaults to `'bottom'`. */
  position?: 'top' | 'bottom';
  /** Maximum toasts shown at once (older ones wait in the queue). Defaults to 3. */
  max?: number;
  /** Test handle for queries. */
  testID?: string;
}

/** One animated entry in the {@link Toaster} stack. */
function ToasterItem({ record }: { record: ToastRecord }) {
  const theme = useTheme<Theme>();
  const opacity = useRef(new Animated.Value(0)).current;
  const duration = theme.animationDuration.fast;

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) {
        return;
      }
      if (reduce) {
        opacity.setValue(1);
        return;
      }
      Animated.timing(opacity, { toValue: 1, duration, useNativeDriver: true }).start();
    });
    return () => {
      cancelled = true;
    };
  }, [opacity, duration]);

  return (
    // The row spans the region, wider than the card on a wide screen; let
    // touches beside the card through (GHD-124).
    <Animated.View style={[styles.passThrough, { opacity, width: '100%', alignItems: 'center' }]}>
      <Toast
        variant={record.variant}
        title={record.title}
        description={record.description}
        onDismiss={() => dismiss(record.id)}
        testID={`toast-${record.id}`}
      />
    </Animated.View>
  );
}

// The package builds without the DOM types; this is the part of it used here.
interface FocusNode {
  focus(): void;
  readonly isConnected: boolean;
  readonly ownerDocument?: FocusDocument | null;
}
interface FocusDocument extends FocusOutTarget {
  readonly activeElement: FocusNode | null;
  readonly body: unknown;
}
interface FocusOutTarget {
  addEventListener(
    type: 'focusout',
    listener: (event: ComposedEvent) => void,
    capture: boolean,
  ): void;
  removeEventListener(
    type: 'focusout',
    listener: (event: ComposedEvent) => void,
    capture: boolean,
  ): void;
}
interface ComposedEvent {
  composedPath(): readonly unknown[];
}
interface ShadowRootLike extends FocusOutTarget {
  readonly host?: { getRootNode(): unknown };
}
interface FocusRegion {
  contains(node: unknown): boolean;
  getRootNode(): unknown;
}

/** The page's `document` on the web, where react-native-web renders to the DOM. */
function webDocument(): FocusDocument | undefined {
  return Platform.OS === 'web' ? (globalThis as { document?: FocusDocument }).document : undefined;
}

/**
 * On the web, when the toast that has the focus goes away, its removed Dismiss
 * button takes the focus with it to `body`. Remembers where the focus came from
 * when it entered the toaster region and sends it back there, as the React and
 * Web Components toasters do. A toast never takes the focus itself (GHD-126).
 */
function useReturnFocusFromToasts(toasts: readonly ToastRecord[]) {
  const region = useRef<View>(null);
  const returnTo = useRef<FocusNode | null>(null);
  // The element in the toasts that has (or last had) the focus.
  const focused = useRef<FocusNode | null>(null);
  // The element that lost the focus last, read from the composed path: a focus
  // event's `relatedTarget` is retargeted to the host of a shadow root.
  const lastBlurred = useRef<FocusNode | null>(null);

  const inRegion = (node: unknown) =>
    node != null && ((region.current as unknown as FocusRegion | null)?.contains(node) ?? false);

  // A move inside one shadow root stops at that root, so every shadow root the
  // region sits in is watched as well as the document.
  const mounted = toasts.length > 0;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `inRegion` reads only refs; `mounted` re-reads the region's root.
  useEffect(() => {
    const doc = webDocument();
    if (!doc) {
      return;
    }
    const onFocusOut = (event: ComposedEvent) => {
      const node = event.composedPath()[0];
      if (node != null && !inRegion(node)) {
        lastBlurred.current = node as FocusNode;
      }
    };
    const targets: FocusOutTarget[] = [doc];
    let root = (region.current as unknown as FocusRegion | null)?.getRootNode() as
      | ShadowRootLike
      | undefined;
    while (root != null && root !== doc) {
      targets.push(root);
      // A shadow root has a host; a document (an iframe's) ends the walk.
      root = root.host?.getRootNode() as ShadowRootLike | undefined;
    }
    for (const target of targets) {
      target.addEventListener('focusout', onFocusOut, true);
    }
    return () => {
      for (const target of targets) {
        target.removeEventListener('focusout', onFocusOut, true);
      }
    };
  }, [mounted]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after every change to the toasts.
  useEffect(() => {
    const doc = webDocument();
    // Only when the element that had the focus was removed with its toast.
    if (!doc || !focused.current || focused.current.isConnected) {
      return;
    }
    const target = returnTo.current;
    // The document the toaster renders into, which may be an iframe's.
    const owner = focused.current.ownerDocument ?? doc;
    focused.current = null;
    returnTo.current = null;
    const active = owner.activeElement;
    // The focus may have moved on in the same commit (an input's autoFocus).
    // jsdom keeps a removed element as the active element.
    const lost = active === null || active === owner.body || !active.isConnected;
    if (lost && target?.isConnected) {
      target.focus();
    }
  }, [toasts]);

  if (Platform.OS !== 'web') {
    return { region, focusProps: {} };
  }
  // react-native-web passes these React focus events (which bubble) to the DOM.
  const focusProps = {
    onFocus: (event: { relatedTarget: unknown; target: unknown }) => {
      if (!inRegion(event.relatedTarget)) {
        returnTo.current = event.relatedTarget == null ? null : lastBlurred.current;
      }
      focused.current = event.target as FocusNode;
    },
    onBlur: (event: { relatedTarget: unknown; target: unknown }) => {
      if (inRegion(event.relatedTarget)) {
        return;
      }
      // Left for the page, or blurred on a toast that is still there (a click
      // on a part of the page that takes no focus). A button removed with its
      // toast is no longer in the document.
      if (event.relatedTarget != null || (event.target as FocusNode).isConnected) {
        focused.current = null;
        returnTo.current = null;
      }
    },
  } as Readonly<Record<never, never>>;
  return { region, focusProps };
}

/**
 * The toast viewport. Mount one `Toaster` near the root of the app; it
 * subscribes to the module-level store and stacks the active toasts at the top
 * or bottom edge. Entrance is faded unless the OS "reduce motion" setting is on.
 * Also exported as `ToastProvider`.
 *
 * Like the React and Web Components toasters it is not modal: the focus stays
 * where it was, and touches and clicks outside a toast reach the app (GHD-124).
 * Mount it as the last child of the app's root view:
 *
 * - On iOS and Android the region is positioned absolutely in the view that
 *   holds the `Toaster`, against its edge, not inside its padding. It does not
 *   add the safe-area insets itself, so put the `Toaster` in a view inside a
 *   `SafeAreaView`, not directly in the `SafeAreaView`.
 * - On the web it is fixed to the viewport, unless an ancestor has a transform,
 *   as a `ScrollView` does: then it is fixed to that ancestor. Like the React
 *   toaster, it does not add `env(safe-area-inset-*)`.
 *
 * It is drawn under an open `Modal`.
 */
export function Toaster({ position = 'bottom', max = 3, testID }: ToasterProps) {
  const theme = useTheme<Theme>();
  const [toasts, setToasts] = useState<ToastRecord[]>([]);

  useEffect(() => subscribeToasts(setToasts), []);

  // Keep the most recent `max`; older ones stay queued until room frees up.
  const visible = toasts.slice(-max);
  const { region, focusProps } = useReturnFocusFromToasts(visible);
  if (visible.length === 0) {
    return null;
  }

  return (
    <TextColorReset>
      <View
        ref={region}
        {...focusProps}
        style={[
          styles.passThrough,
          {
            // Not a react-native `Modal`: that covers the app, traps the focus and,
            // on the web, takes every click (GHD-124). `passThrough` lets
            // touches outside the toasts through to the app.
            position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as ViewStyle['position'],
            left: 0,
            right: 0,
            [position]: 0,
            zIndex: theme.toastZIndex,
            alignItems: 'center',
            padding: theme.spacing.md,
            gap: theme.spacing.sm,
          },
        ]}
        testID={testID}
      >
        {visible.map((record) => (
          <ToasterItem key={record.id} record={record} />
        ))}
      </View>
    </TextColorReset>
  );
}

const styles = StyleSheet.create({
  // react-native-web turns `box-none` into CSS (`pointer-events: none` with
  // `auto` on the children) only in a StyleSheet, not in an inline style.
  passThrough: { pointerEvents: 'box-none' },
});

/** Alias for {@link Toaster} — the provider you mount once in the tree. */
export const ToastProvider = Toaster;
