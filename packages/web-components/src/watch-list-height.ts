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
