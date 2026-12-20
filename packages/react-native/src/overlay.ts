import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Platform } from 'react-native';

/** The props {@link panelDialogProps} returns. */
export interface PanelDialogProps {
  role?: 'dialog';
  accessibilityLabel?: string;
  'aria-modal'?: boolean;
  accessibilityViewIsModal?: boolean;
}

/**
 * Dialog props for the panel a component shows in a `Modal` (GHD-117).
 *
 * On the web, react-native-web renders the Modal overlay itself as a `dialog`,
 * named with the Modal's `accessibilityLabel`. The panel inside it is not a
 * dialog too: two nested dialogs with the same name are announced twice, and
 * `getByRole('dialog', { name })` finds both.
 *
 * iOS and Android keep the panel a dialog named `label`. A `modal` panel also
 * keeps `accessibilityViewIsModal`, so VoiceOver ignores the content behind it.
 *
 * @param label  The panel's accessible name.
 * @param options.modal  Whether the panel is modal (a dialog, not a popover).
 */
export function panelDialogProps(
  label: string | undefined,
  { modal }: { modal: boolean },
): PanelDialogProps {
  if (Platform.OS === 'web') {
    return {};
  }
  return modal
    ? {
        role: 'dialog',
        'aria-modal': true,
        accessibilityViewIsModal: true,
        accessibilityLabel: label,
      }
    : { role: 'dialog', accessibilityLabel: label };
}

/**
 * Props that React Native's types reject where they are spread, mostly
 * attributes that react-native-web passes to the DOM, such as `tabIndex: null`
 * or `aria-current`. The empty record lets them spread onto any view.
 */
export type WebOnlyProps = Readonly<Record<never, never>>;

/**
 * Props that take a disabled item in a `Modal` panel out of focus on the web
 * (GHD-119, GHD-117).
 *
 * react-native-web gives a disabled Pressable `tabindex="-1"`, and its Modal
 * focus trap focuses any element whose `focus()` succeeds, including one with
 * `tabindex="-1"`. That would put the focus on a disabled item when the panel
 * opens with it first, or when Tab wraps onto it. react-native-web leaves out
 * `tabindex` for a value other than 0 or -1, so this passes `null`. The item
 * stays `aria-disabled`. iOS and Android already skip a disabled item.
 *
 * @param disabled  Whether the item is disabled.
 */
export function disabledItemFocusProps(disabled = false): WebOnlyProps {
  if (Platform.OS === 'web' && disabled) {
    return { tabIndex: null } as unknown as WebOnlyProps;
  }
  return {};
}

// The package builds without the DOM types; these are the parts of them that
// the focus helpers use.
/** An element that can take the focus. */
export interface FocusTarget {
  focus(): void;
  readonly isConnected: boolean;
}
/** A document, as far as the focus helpers read it. */
export interface FocusDocument {
  readonly activeElement: FocusTarget | null;
  readonly body: unknown;
}

/** The page's `document` on the web, where react-native-web renders to the DOM. */
export function webDocument(): FocusDocument | undefined {
  return Platform.OS === 'web' ? (globalThis as { document?: FocusDocument }).document : undefined;
}

/**
 * Focus `target` if the focus was lost: it is on no element, on `body`, or on an
 * element no longer in the document (jsdom keeps a removed element focused).
 */
export function returnFocus(doc: FocusDocument, target: FocusTarget): void {
  const active = doc.activeElement;
  if (target.isConnected && (active === null || active === doc.body || !active.isConnected)) {
    target.focus();
  }
}

/** `useLayoutEffect` where there is a DOM; no warning when rendered on a server. */
const useDOMLayoutEffect =
  typeof (globalThis as { document?: unknown }).document !== 'undefined'
    ? useLayoutEffect
    : useEffect;

/**
 * On the web, returns the focus to the element that had it when `open` became
 * true, or to `target` when given, once the panel's `Modal` is gone and only if
 * the focus was lost with it (GHD-122). Pass the result to the `Modal` as
 * `onDismiss`, which react-native-web calls after the Modal's content has
 * unmounted. If the component unmounts first, it returns the focus then.
 *
 * react-native-web's Modal focus trap does this only for the element focused
 * when the trap mounts. A search box with `autoFocus` takes the focus first, so
 * the trap remembers the box, which closes with the panel. Its restore also
 * goes through `UIManager.focus`, which gives an element without a tabindex
 * `tabindex="-1"` and takes a plain `<button>` out of the Tab order, and it
 * runs even when the focus has already moved on. This hook calls `focus()`,
 * and only when the focus would otherwise be on `body`. Give `target` when the
 * panel has its own trigger: a click does not focus a button in Safari, so the
 * focused element may not be the trigger.
 */
export function useReturnFocusOnDismiss(
  open: boolean,
  target?: { readonly current: unknown },
): () => void {
  // Set while a committed panel is open or closing, until the focus returns.
  const pending = useRef<FocusTarget | null>(null);
  const candidate = useRef<FocusTarget | null>(null);
  const committedOpen = useRef(false);
  // Read in render: a child's `autoFocus` moves the focus during the commit,
  // before any effect of this component runs. It counts only once committed.
  if (open && !committedOpen.current) {
    candidate.current = ((target?.current as FocusTarget | null | undefined) ??
      webDocument()?.activeElement ??
      null) as FocusTarget | null;
  }
  useDOMLayoutEffect(() => {
    // A panel that reopens before it was dismissed keeps its first target: the
    // focus may still be in the closing panel.
    if (open && !committedOpen.current && webDocument() && pending.current === null) {
      pending.current = candidate.current;
    }
    committedOpen.current = open;
  }, [open]);
  useEffect(
    () => () => {
      const doc = webDocument();
      if (doc && pending.current) {
        returnFocus(doc, pending.current);
      }
    },
    [],
  );
  return useCallback(() => {
    // A late dismissal of an earlier close, after the panel reopened.
    if (committedOpen.current) {
      return;
    }
    const doc = webDocument();
    if (doc && pending.current) {
      returnFocus(doc, pending.current);
    }
    pending.current = null;
  }, []);
}
