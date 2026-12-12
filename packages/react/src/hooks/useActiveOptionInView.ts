import { type RefObject, useEffect, useRef } from 'react';
import { scrollToOption } from '../lib/scrollToOption.js';

/**
 * Scrolls an open list to the option with this id when the list first gets its
 * height, starting from the top, and again whenever its size can have hidden a row:
 * when it gets shorter, as with an on-screen keyboard, or when its width changes and
 * rows wrap anew. A change of the option alone does not scroll: the
 * pointer also changes it, and must not move the list under itself (GHD-131).
 */
export function useActiveOptionInView(
  listRef: RefObject<HTMLElement | null>,
  open: boolean,
  optionId: string | undefined,
): void {
  const latestId = useRef(optionId);
  useEffect(() => {
    latestId.current = optionId;
  }, [optionId]);

  useEffect(() => {
    const list = listRef.current;
    if (!open || !list || typeof ResizeObserver === 'undefined') {
      return;
    }
    let height = Number.POSITIVE_INFINITY;
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (height === Number.POSITIVE_INFINITY) {
        list.scrollTop = 0;
      }
      const canHideRow = list.clientHeight < height || list.clientWidth !== width;
      if (canHideRow && latestId.current !== undefined) {
        scrollToOption(list, latestId.current);
      }
      height = list.clientHeight;
      width = list.clientWidth;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [listRef, open]);
}
