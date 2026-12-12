/**
 * Scrolls `list` just enough to show the option with this id. The control keeps
 * DOM focus while `aria-activedescendant` moves, so the browser does not do this
 * by itself (GHD-131). Unlike `scrollIntoView`, it never scrolls the page around
 * the list.
 */
export function scrollToOption(list: HTMLElement | null, optionId: string): void {
  if (!list || list.clientHeight === 0) {
    return;
  }
  const option = Array.from(list.querySelectorAll('[role="option"]')).find(
    ({ id }) => id === optionId,
  );
  if (!option) {
    return;
  }
  const { paddingTop, paddingBottom } = getComputedStyle(list);
  const top = list.getBoundingClientRect().top + list.clientTop;
  const { top: optionTop, bottom: optionBottom } = option.getBoundingClientRect();
  const above = top + (Number.parseFloat(paddingTop) || 0) - optionTop;
  const below = optionBottom - (top + list.clientHeight - (Number.parseFloat(paddingBottom) || 0));
  if (above > 0) {
    list.scrollTop -= above;
  } else if (below > 0) {
    list.scrollTop += below;
  }
}
