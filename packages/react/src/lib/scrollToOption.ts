import { scrollToOption as scrollToOptionElement } from '@ghds/core/dom';

/**
 * Scrolls `list` just enough to show the option with this id, as
 * `@ghds/core/dom`'s `scrollToOption` does for an element. Returns whether there
 * was an option to show.
 */
export function scrollToOption(list: HTMLElement | null, optionId: string): boolean {
  const option = list
    ? Array.from(list.querySelectorAll('[role="option"]')).find(({ id }) => id === optionId)
    : undefined;
  return scrollToOptionElement(list, option ?? null);
}
