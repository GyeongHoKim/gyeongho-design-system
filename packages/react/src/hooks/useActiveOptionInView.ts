import { type RefObject, useEffect, useInsertionEffect, useRef } from 'react';
import { scrollToOption } from '../lib/scrollToOption.js';

/**
 * Scrolls an open list to the option with this id when the list first gets its
 * height, starting from the top, and again whenever its size can have hidden a row:
 * when it gets shorter, as with an on-screen keyboard, or when its width changes and
 * rows wrap anew. Until the option is there, every change of the size tries again,
 * for options that load after the list opened. A change of the text, the number or the
 * ids of the rows also scrolls, as it can move the option anywhere in the list. A change
 * of the option alone does not scroll: the pointer also changes it, and must not move the
 * list under itself (GHD-131).
 */
export function useActiveOptionInView(
  listRef: RefObject<HTMLElement | null>,
  open: boolean,
  optionId: string | undefined,
): void {
  const latestId = useRef(optionId);
  // Before the `MutationObserver` below runs, which `useEffect` would not guarantee.
  useInsertionEffect(() => {
    latestId.current = optionId;
  }, [optionId]);

  useEffect(() => {
    const list = listRef.current;
    if (!open || !list || typeof ResizeObserver === 'undefined') {
      return;
    }
    let height = Number.POSITIVE_INFINITY;
    let width = 0;
    let shown = false;
    const observer = new ResizeObserver(() => {
      if (height === Number.POSITIVE_INFINITY) {
        list.scrollTop = 0;
      }
      const canHideRow = list.clientHeight < height || list.clientWidth !== width;
      if ((!shown || canHideRow) && latestId.current !== undefined) {
        shown = scrollToOption(list, latestId.current) || shown;
      }
      height = list.clientHeight;
      width = list.clientWidth;
    });
    observer.observe(list);
    const rows = new MutationObserver(() => {
      if (latestId.current !== undefined) {
        shown = scrollToOption(list, latestId.current) || shown;
      }
    });
    rows.observe(list, {
      childList: true,
      characterData: true,
      subtree: true,
      attributeFilter: ['id'],
    });
    return () => {
      observer.disconnect();
      rows.disconnect();
    };
  }, [listRef, open]);
}
