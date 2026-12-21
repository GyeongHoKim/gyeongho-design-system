// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { scrollToOption } from './scroll-to-option.js';

/** jsdom has no layout, so this gives a list and its one option a box that follows `scrollTop`. */
function layOut({
  scale = 1,
  listHeight = 200,
  optionTop,
  optionHeight = 30,
}: {
  scale?: number;
  listHeight?: number;
  optionTop: number;
  optionHeight?: number;
}): HTMLElement {
  const list = document.createElement('div');
  list.innerHTML = '<div role="option" id="a"></div>';
  document.body.replaceChildren(list);
  const rect = (top: number, height: number) =>
    ({ top, height, bottom: top + height }) as unknown as DOMRect;
  Object.defineProperties(list, {
    clientHeight: { value: Math.round(listHeight) },
    offsetHeight: { value: Math.round(listHeight) },
  });
  list.getBoundingClientRect = () => rect(0, listHeight * scale);
  (list.firstElementChild as HTMLElement).getBoundingClientRect = () =>
    rect((optionTop - list.scrollTop) * scale, optionHeight * scale);
  return list;
}

/** Where the option is in the visible part of the list, in the list's own pixels. */
const positionIn = (list: HTMLElement, optionTop: number): number => optionTop - list.scrollTop;

describe('scrollToOption (GHD-131)', () => {
  it('scrolls just enough to show an option below or above', () => {
    const list = layOut({ optionTop: 400 });
    scrollToOption(list, list.querySelector('#a'));
    expect(positionIn(list, 400)).toBeCloseTo(170);
    list.scrollTop = 1000;
    scrollToOption(list, list.querySelector('#a'));
    expect(positionIn(list, 400)).toBeCloseTo(0);
  });

  it('does not scroll when the option is in view', () => {
    const list = layOut({ optionTop: 100 });
    list.scrollTop = 50;
    scrollToOption(list, list.querySelector('#a'));
    expect(list.scrollTop).toBe(50);
  });

  it.each([
    [1, 200.4],
    [0.8, 200],
    [0.8, 200.4],
  ])('reaches a distant option at scale %s in a list %spx high', (scale, listHeight) => {
    const list = layOut({ scale, listHeight, optionTop: 20000 });
    scrollToOption(list, list.querySelector('#a'));
    expect(positionIn(list, 20000)).toBeGreaterThan(169);
    expect(positionIn(list, 20000)).toBeLessThan(171);
  });

  it('keeps the start of an option that is taller than the list in view', () => {
    const list = layOut({ optionTop: 400, optionHeight: 300 });
    scrollToOption(list, list.querySelector('#a'));
    expect(positionIn(list, 400)).toBeCloseTo(0);
    scrollToOption(list, list.querySelector('#a'));
    expect(positionIn(list, 400)).toBeCloseTo(0);
  });
});
