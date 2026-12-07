import { useCallback, useEffect, useRef } from 'react';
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

/** The props {@link disabledItemFocusProps} returns: none, or no `tabindex`. */
export type DisabledItemFocusProps = Readonly<Record<never, never>>;

/**
 * Props that take a disabled item in a `Modal` panel out of focus on the web
 * (GHD-119, GHD-117).
 *
 * react-native-web gives a disabled Pressable `tabindex="-1"`, and its Modal
 * focus trap focuses any element whose `focus()` succeeds, so a disabled item
 * got the focus when the panel opened, if it came first, or when Tab wrapped
 * onto it. react-native-web leaves out `tabindex` for a value other than 0 or
 * -1, so this passes `null`. The item stays `aria-disabled`. iOS and Android
 * already skip a disabled item.
 *
 * @param disabled  Whether the item is disabled.
 */
export function disabledItemFocusProps(disabled = false): DisabledItemFocusProps {
  if (Platform.OS === 'web' && disabled) {
    return { tabIndex: null } as unknown as DisabledItemFocusProps;
  }
  return {};
}

// The package builds without the DOM types; this is the part of it used here.
interface FocusTarget {
  focus(): void;
  readonly isConnected: boolean;
  getAttribute(name: string): string | null;
  removeAttribute(name: string): void;
}
interface FocusDocument {
  readonly activeElement: FocusTarget | null;
  readonly body: unknown;
}

/** The page's `document` on the web, where react-native-web renders to the DOM. */
function webDocument(): FocusDocument | undefined {
  return Platform.OS === 'web' ? (globalThis as { document?: FocusDocument }).document : undefined;
}

/** Where to return the focus, and whether it had a `tabindex` when the panel opened. */
interface ReturnFocus {
  target: FocusTarget | null;
  hadTabIndex: boolean;
}

/**
 * Focus `target` if the focus was lost: it is on no element, on `body`, or on an
 * element no longer in the document (jsdom keeps a removed element focused).
 * Takes back a `tabindex="-1"` that react-native-web's `UIManager.focus` gave
 * the target, which takes an element out of the Tab order.
 */
function returnFocus(doc: FocusDocument, { target, hadTabIndex }: ReturnFocus): void {
  if (!target?.isConnected) {
    return;
  }
  if (!hadTabIndex && target.getAttribute('tabindex') === '-1') {
    target.removeAttribute('tabindex');
  }
  const active = doc.activeElement;
  if (active === null || active === doc.body || !active.isConnected) {
    target.focus();
  }
}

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
 * only when the focus would otherwise be on `body`, and takes back such a
 * `tabindex`. Give `target` when the panel has its own trigger: a click does not
 * focus a button in Safari, so the focused element may not be the trigger.
 */
export function useReturnFocusOnDismiss(
  open: boolean,
  target?: { readonly current: unknown },
): () => void {
  // Set while a panel is open or closing, until the focus has been returned.
  const pending = useRef<ReturnFocus | null>(null);
  const openedRef = useRef(false);
  // Read in render: a child's `autoFocus` moves the focus during the commit,
  // before any effect of this component runs.
  if (open && !openedRef.current) {
    const doc = webDocument();
    const returnTo = ((target?.current as FocusTarget | null | undefined) ??
      doc?.activeElement ??
      null) as FocusTarget | null;
    pending.current = doc
      ? { target: returnTo, hadTabIndex: returnTo?.getAttribute('tabindex') != null }
      : null;
  }
  openedRef.current = open;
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
    const doc = webDocument();
    if (doc && pending.current) {
      returnFocus(doc, pending.current);
    }
    pending.current = null;
  }, []);
}
