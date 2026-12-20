import { useEffect, useRef } from 'react';
import { Platform, type View } from 'react-native';
import {
  type FocusDocument,
  type FocusTarget,
  returnFocus,
  type WebOnlyProps,
  webDocument,
} from './overlay.js';

// More of the DOM types than overlay.ts needs: the toaster listens for
// `focusout` and walks up through shadow roots.
interface FocusNode extends FocusTarget {
  readonly ownerDocument?: FocusDocument | null;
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
type ListeningDocument = FocusDocument & FocusOutTarget;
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

/**
 * On the web, when the toast that has the focus goes away, its removed Dismiss
 * button takes the focus with it to `body`. Remembers where the focus came from
 * when it entered the toaster region and sends it back there, as the React and
 * Web Components toasters do. A toast never takes the focus itself (GHD-126).
 *
 * @param toasts  The toasts on screen. The hook checks the focus after each change.
 * @returns The ref for the toaster region and the focus handlers to spread on it.
 */
export function useReturnFocusFromToasts(toasts: readonly unknown[]) {
  const region = useRef<View>(null);
  const returnTo = useRef<FocusTarget | null>(null);
  // The element in the toasts that has (or last had) the focus.
  const focused = useRef<FocusNode | null>(null);
  // The element that lost the focus last, read from the composed path: a focus
  // event's `relatedTarget` is retargeted to the host of a shadow root.
  const lastBlurred = useRef<FocusTarget | null>(null);

  const inRegion = (node: unknown) =>
    node != null && ((region.current as unknown as FocusRegion | null)?.contains(node) ?? false);

  // A move inside one shadow root stops at that root, so every shadow root the
  // region sits in is watched as well as the document.
  const mounted = toasts.length > 0;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `inRegion` reads only refs; `mounted` re-reads the region's root.
  useEffect(() => {
    const doc = webDocument() as ListeningDocument | undefined;
    if (!doc) {
      return;
    }
    const onFocusOut = (event: ComposedEvent) => {
      const node = event.composedPath()[0];
      if (node != null && !inRegion(node)) {
        lastBlurred.current = node as FocusTarget;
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
    // `returnFocus` leaves the focus alone if it moved on in the same commit
    // (an input's autoFocus).
    if (target) {
      returnFocus(owner, target);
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
  } as WebOnlyProps;
  return { region, focusProps };
}
