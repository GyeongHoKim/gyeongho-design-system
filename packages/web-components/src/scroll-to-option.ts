/**
 * Scrolls `list` just enough to show `option`. The control keeps DOM focus while
 * `aria-activedescendant` moves, so the browser does not do this by itself
 * (GHD-131). Unlike `scrollIntoView`, it never scrolls the page around the list.
 */
export function scrollToOption(list: HTMLElement | null, option: HTMLElement | null): void {
  if (!list || !option || list.clientHeight === 0) {
    return;
  }
  // The browser measures boxes after `zoom` and `transform`, but scrolls before them.
  const box = list.getBoundingClientRect();
  const scale = box.height / list.offsetHeight;
  const row = option.getBoundingClientRect();
  const top = (row.top - box.top) / scale - list.clientTop;
  const bottom = top + row.height / scale;
  const { paddingTop, paddingBottom } = getComputedStyle(list);
  const above = (Number.parseFloat(paddingTop) || 0) - top;
  const below = bottom - (list.clientHeight - (Number.parseFloat(paddingBottom) || 0));
  if (above > 0) {
    list.scrollTop -= above;
  } else if (below > 0) {
    list.scrollTop += below;
  }
}

/**
 * Calls `show` when an opened `list` first gets its height, and again whenever it
 * gets shorter, as when the window or an on-screen keyboard leaves less space.
 * Returns the function that stops watching.
 */
export function watchListHeight(list: HTMLElement | null, show: () => void): () => void {
  if (!list || typeof ResizeObserver === 'undefined') {
    return () => {};
  }
  let height = Number.POSITIVE_INFINITY;
  const observer = new ResizeObserver(() => {
    if (list.clientHeight < height) {
      show();
    }
    height = list.clientHeight;
  });
  observer.observe(list);
  return () => observer.disconnect();
}
