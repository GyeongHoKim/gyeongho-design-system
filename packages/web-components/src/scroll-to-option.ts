/** How far `list` must scroll to show `row`: negative is up, positive is down, 0 is in view. */
function distanceTo(list: HTMLElement, row: Element): number {
  // The browser measures boxes after `zoom` and `transform`, but scrolls before them.
  const box = list.getBoundingClientRect();
  const scale = box.height / list.offsetHeight;
  const rowBox = row.getBoundingClientRect();
  const { paddingTop, paddingBottom } = getComputedStyle(list);
  const visibleTop = Number.parseFloat(paddingTop) || 0;
  const visibleBottom = list.clientHeight - (Number.parseFloat(paddingBottom) || 0);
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
export function scrollToOption(list: HTMLElement | null, option: HTMLElement | null): boolean {
  if (!list || !option || list.clientHeight === 0) {
    return false;
  }
  // `offsetHeight` is rounded, so over a long distance the first step can land a
  // little off. The second step is short and corrects it.
  list.scrollTop += distanceTo(list, option);
  list.scrollTop += distanceTo(list, option);
  return true;
}

/**
 * Calls `show` when an opened `list` first gets its height, with the list back at
 * the top, and again whenever its size can have hidden a row: when it gets shorter,
 * as with an on-screen keyboard, or when its width changes and rows wrap anew.
 * It also calls `show` when the text, the number or the ids of the rows change, which
 * can move the option anywhere in the list. Lit reuses the rows, so of two with the same
 * text only the ids change places. A highlight alone changes none of these.
 * `show` returns whether the option was there. Until it is, every change of the size
 * tries again, for options that load after the list opened.
 * Returns the function that stops watching.
 */
export function watchListHeight(list: HTMLElement | null, show: () => boolean): () => void {
  if (!list || typeof ResizeObserver === 'undefined') {
    return () => {};
  }
  let height = Number.POSITIVE_INFINITY;
  let width = 0;
  let shown = false;
  const observer = new ResizeObserver(() => {
    if (height === Number.POSITIVE_INFINITY) {
      list.scrollTop = 0;
    }
    if (!shown || list.clientHeight < height || list.clientWidth !== width) {
      shown = show() || shown;
    }
    height = list.clientHeight;
    width = list.clientWidth;
  });
  observer.observe(list);
  const rows = new MutationObserver(() => {
    shown = show() || shown;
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
}
