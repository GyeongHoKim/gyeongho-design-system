let holders = 0;
let pageUserSelect = '';

/**
 * Turn off text selection on the page while a drag is in progress, so it does
 * not follow the pointer across the panels. Returns the release function;
 * calling it more than once does nothing.
 *
 * Every drag on the page shares one lock. If each drag saved and restored the
 * body's `user-select` itself, a drag that started during another would save
 * the first one's `none` and put it back at the end, leaving the page
 * unselectable. The page's own value comes back when the last holder releases.
 */
export function lockTextSelection(): () => void {
  const body = document.body;
  if (holders === 0) {
    pageUserSelect = body.style.userSelect;
    body.style.userSelect = 'none';
  }
  holders += 1;
  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    holders -= 1;
    if (holders === 0) {
      body.style.userSelect = pageUserSelect;
    }
  };
}
