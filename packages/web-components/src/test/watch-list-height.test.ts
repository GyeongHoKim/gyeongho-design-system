import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { watchListHeight } from '../watch-list-height.js';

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
