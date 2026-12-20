import { describe, expect, it } from 'vitest';
import { scrollToOption } from './scrollToOption.js';

/**
 * A 200px list holding options `a` and `b`, with `b` 400px down. jsdom has no
 * layout, so the boxes are given by hand and follow `scrollTop`. The scrolling
 * itself is tested in `@ghds/core/dom`; these tests check the id lookup.
 */
function layOut(): HTMLElement {
  const list = document.createElement('div');
  list.innerHTML = '<div role="option" id="a"></div><div role="option" id="b"></div>';
  document.body.replaceChildren(list);
  Object.defineProperties(list, {
    clientHeight: { value: 200 },
    offsetHeight: { value: 200 },
  });
  const box = (top: number, height = 30) =>
    ({ top, height, bottom: top + height }) as unknown as DOMRect;
  list.getBoundingClientRect = () => box(0, 200);
  const [a, b] = Array.from(list.children) as HTMLElement[];
  if (a) a.getBoundingClientRect = () => box(-list.scrollTop);
  if (b) b.getBoundingClientRect = () => box(400 - list.scrollTop);
  return list;
}

describe('scrollToOption', () => {
  it('scrolls to the option with the given id', () => {
    const list = layOut();
    expect(scrollToOption(list, 'b')).toBe(true);
    expect(list.scrollTop).toBeCloseTo(230);
  });

  it('leaves the list alone when no option has the id', () => {
    const list = layOut();
    expect(scrollToOption(list, 'missing')).toBe(false);
    expect(list.scrollTop).toBe(0);
  });

  it('returns false without a list', () => {
    expect(scrollToOption(null, 'a')).toBe(false);
  });
});
