import { toPx } from '../units.js';

/** How far `list` must scroll to show `row`: negative is up, positive is down, 0 is in view. */
function distanceTo(list: HTMLElement, row: Element): number {
  // The browser measures boxes after `zoom` and `transform`, but scrolls before them.
  const box = list.getBoundingClientRect();
  const scale = box.height / list.offsetHeight;
  const rowBox = row.getBoundingClientRect();
  const { paddingTop, paddingBottom } = getComputedStyle(list);
  const visibleTop = toPx(paddingTop);
  const visibleBottom = list.clientHeight - toPx(paddingBottom);
  const top = (rowBox.top - box.top) / scale - list.clientTop - visibleTop;
  const bottom = top + visibleTop + rowBox.height / scale - visibleBottom;
  if (top < 0) {
    return top;
  }
  // A row taller than the list shows its start.
  return Math.max(0, Math.min(bottom, top));
}

/**
 * Scrolls `list` just enough to show `option`. The control keeps DOM focus while
 * `aria-activedescendant` moves, so the browser does not do this by itself
 * (GHD-131). Unlike `scrollIntoView`, it never scrolls the page around the list.
 * Returns whether there was an option to show.
 */
export function scrollToOption(list: HTMLElement | null, option: Element | null): boolean {
  if (!list || !option || list.clientHeight === 0) {
    return false;
  }
  // `offsetHeight` is rounded, so over a long distance the first step can land a
  // little off. The second step is short and corrects it.
  list.scrollTop += distanceTo(list, option);
  list.scrollTop += distanceTo(list, option);
  return true;
}
