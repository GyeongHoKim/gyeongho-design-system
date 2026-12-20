import { type KeyboardEvent, type RefObject, useEffect, useRef } from 'react';
import { FOCUSABLE } from '../lib/focusable.js';
import { isComposing } from '../lib/isComposing.js';
import { useLatestRef } from './useLatestRef.js';

export interface UseFocusTrapResult<E extends HTMLElement> {
  /** Attach to the element that should trap focus. */
  readonly containerRef: RefObject<E | null>;
  /** Attach to the container; forwards Escape and cycles Tab within the trap. */
  readonly onKeyDown: (event: KeyboardEvent<E>) => void;
}

/**
 * The modal behaviour that Modal, AlertDialog, Sheet and Drawer share. While `active`,
 * focus moves into the container, `Tab` and `Shift+Tab` cycle within it and body scroll
 * is locked. When it turns off, focus returns to the element that had it before.
 * `onEscape` is called when Escape is pressed.
 */
export function useFocusTrap<E extends HTMLElement = HTMLElement>(
  active: boolean,
  onEscape: () => void,
): UseFocusTrapResult<E> {
  const containerRef = useRef<E | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const onEscapeRef = useLatestRef(onEscape);

  useEffect(() => {
    if (!active) {
      return;
    }
    previousFocus.current = (document.activeElement as HTMLElement) ?? null;
    const container = containerRef.current;
    const focusables = container?.querySelectorAll<HTMLElement>(FOCUSABLE);
    (focusables && focusables.length > 0 ? focusables[0] : container)?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus.current?.focus?.();
    };
  }, [active]);

  const onKeyDown = (event: KeyboardEvent<E>) => {
    if (event.key === 'Escape' && !isComposing(event.nativeEvent)) {
      event.stopPropagation();
      onEscapeRef.current();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const focusables = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const activeEl = document.activeElement;
    // Clicking a part of the panel that cannot take focus focuses the container
    // itself, so Shift+Tab from there has to wrap as it would from the first element.
    if (event.shiftKey && (activeEl === first || activeEl === container)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && activeEl === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  return { containerRef, onKeyDown };
}
