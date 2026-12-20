import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scrollToOption, watchListHeight } from '../scroll-to-option.js';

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

/** A ResizeObserver whose callback the test fires, since jsdom has no layout to observe. */
class ManualResizeObserver {
  static last: ManualResizeObserver | undefined;
  disconnected = false;

  constructor(private readonly callback: ResizeObserverCallback) {
    ManualResizeObserver.last = this;
  }

  observe(): void {}
  unobserve(): void {}
  disconnect(): void {
    this.disconnected = true;
  }

  fire(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

/** A list of two rows whose size the test sets, then reports through the observer. */
function sizedList() {
  const list = document.createElement('div');
  list.innerHTML = '<div role="option" id="a">Apple</div><div role="option" id="b">Banana</div>';
  document.body.replaceChildren(list);
  const box = { height: 0, width: 0 };
  Object.defineProperties(list, {
    clientHeight: { get: () => box.height },
    clientWidth: { get: () => box.width },
  });
  return {
    list,
    resize(height: number, width = 100): void {
      box.height = height;
      box.width = width;
      ManualResizeObserver.last?.fire();
    },
  };
}

/** MutationObserver callbacks run as a microtask after the change. */
const mutationsDelivered = (): Promise<void> => Promise.resolve();

describe('watchListHeight', () => {
  beforeEach(() => {
    ManualResizeObserver.last = undefined;
    vi.stubGlobal('ResizeObserver', ManualResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('returns a no-op without a list', () => {
    const show = vi.fn(() => true);
    expect(() => watchListHeight(null, show)()).not.toThrow();
    expect(ManualResizeObserver.last).toBeUndefined();
    expect(show).not.toHaveBeenCalled();
  });

  it('shows the option from the top once the list first gets its size', () => {
    const { list, resize } = sizedList();
    list.scrollTop = 80;
    const show = vi.fn(() => {
      expect(list.scrollTop).toBe(0);
      return true;
    });
    watchListHeight(list, show);
    resize(200);
    expect(show).toHaveBeenCalledTimes(1);
  });

  it('leaves the scroll alone when the list only grows taller', () => {
    const { list, resize } = sizedList();
    const show = vi.fn(() => true);
    watchListHeight(list, show);
    resize(200);
    list.scrollTop = 40;
    resize(260);
    expect(show).toHaveBeenCalledTimes(1);
    expect(list.scrollTop).toBe(40);
  });

  it('shows the option again when the list gets shorter or changes width', () => {
    const { list, resize } = sizedList();
    const show = vi.fn(() => true);
    watchListHeight(list, show);
    resize(200);
    resize(120);
    expect(show).toHaveBeenCalledTimes(2);
    resize(120, 160);
    expect(show).toHaveBeenCalledTimes(3);
  });

  it('keeps trying on every resize until the option is there', () => {
    const { list, resize } = sizedList();
    const show = vi.fn(() => false);
    watchListHeight(list, show);
    resize(200);
    resize(260);
    expect(show).toHaveBeenCalledTimes(2);
    show.mockReturnValue(true);
    resize(300);
    resize(340);
    expect(show).toHaveBeenCalledTimes(3);
  });

  it("shows the option again when a row's text or id changes", async () => {
    const { list, resize } = sizedList();
    const show = vi.fn(() => true);
    watchListHeight(list, show);
    resize(200);
    const row = list.querySelector('#a') as HTMLElement;
    (row.firstChild as Text).data = 'Apricot';
    await mutationsDelivered();
    expect(show).toHaveBeenCalledTimes(2);
    row.id = 'c';
    await mutationsDelivered();
    expect(show).toHaveBeenCalledTimes(3);
  });

  it('ignores a highlight that only changes other attributes', async () => {
    const { list, resize } = sizedList();
    const show = vi.fn(() => true);
    watchListHeight(list, show);
    resize(200);
    list.querySelector('#a')?.setAttribute('aria-selected', 'true');
    await mutationsDelivered();
    expect(show).toHaveBeenCalledTimes(1);
  });

  it('stops watching both size and rows once stopped', async () => {
    const { list, resize } = sizedList();
    const show = vi.fn(() => true);
    const stop = watchListHeight(list, show);
    resize(200);
    stop();
    expect(ManualResizeObserver.last?.disconnected).toBe(true);
    list.append(Object.assign(document.createElement('div'), { id: 'c' }));
    await mutationsDelivered();
    expect(show).toHaveBeenCalledTimes(1);
  });
});
