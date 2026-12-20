import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GhButton } from '../components/button.js';
import { GhCarousel } from '../components/carousel.js';
import { GhCarouselItem } from '../components/carousel-item.js';
import { cleanup, mount, nth, press } from './fixture.js';

async function mountCarousel(slides = 3, props: Partial<GhCarousel> = {}): Promise<GhCarousel> {
  const el = new GhCarousel();
  el.innerHTML = Array.from(
    { length: slides },
    (_, i) => `<gh-carousel-item>Slide ${i + 1}</gh-carousel-item>`,
  ).join('');
  Object.assign(el, props);
  await mount(el);
  await el.updateComplete;
  return el;
}

function buttons(el: GhCarousel): HTMLElement[] {
  return [...(el.shadowRoot?.querySelectorAll<HTMLElement>('gh-button.control') ?? [])];
}

/** The native button inside the gh-button labelled `label`, the element a user presses. */
async function control(
  el: GhCarousel,
  label: 'Previous slide' | 'Next slide',
): Promise<HTMLButtonElement> {
  const host = el.shadowRoot?.querySelector<GhButton>(`gh-button[aria-label="${label}"]`);
  await host?.updateComplete;
  const button = host?.shadowRoot?.querySelector('button');
  if (!button) {
    throw new Error(`gh-carousel has no "${label}" control`);
  }
  return button;
}

function viewportOf(el: GhCarousel): HTMLElement {
  const viewport = el.shadowRoot?.querySelector<HTMLElement>('.viewport');
  if (!viewport) {
    throw new Error('missing viewport');
  }
  return viewport;
}

type ViewportGeometry = Partial<
  Record<
    'scrollLeft' | 'scrollWidth' | 'clientWidth' | 'scrollTop' | 'scrollHeight' | 'clientHeight',
    number
  >
>;

function setGeometry(viewport: HTMLElement, geometry: ViewportGeometry): void {
  for (const [key, value] of Object.entries(geometry)) {
    Object.defineProperty(viewport, key, { value, configurable: true });
  }
}

/** A ResizeObserver the test fires by hand, since jsdom never measures anything. */
class ManualResizeObserver {
  static readonly observing = new Set<ManualResizeObserver>();

  constructor(private readonly callback: ResizeObserverCallback) {}

  observe(): void {
    ManualResizeObserver.observing.add(this);
  }
  unobserve(): void {}
  disconnect(): void {
    ManualResizeObserver.observing.delete(this);
  }

  static resizeAll(): void {
    for (const observer of ManualResizeObserver.observing) {
      observer.callback([], observer as unknown as ResizeObserver);
    }
  }
}

/**
 * Give the viewport a scroll geometry (jsdom reports zeros), fire the `scroll`
 * event the carousel listens to, and wait for the re-render. Returns a spy on
 * the viewport's `scrollBy`.
 */
async function stubViewport(el: GhCarousel, geometry: ViewportGeometry) {
  const viewport = viewportOf(el);
  setGeometry(viewport, geometry);
  const scrollBy = vi.fn();
  viewport.scrollBy = scrollBy as unknown as HTMLElement['scrollBy'];
  viewport.dispatchEvent(new Event('scroll'));
  await el.updateComplete;
  return scrollBy;
}

function dots(el: GhCarousel): HTMLButtonElement[] {
  return [
    ...(el.shadowRoot?.querySelectorAll<HTMLButtonElement>('button[aria-label^="Go to slide"]') ??
      []),
  ];
}

function activeDots(el: GhCarousel): number[] {
  return dots(el).flatMap((dot, i) => (dot.hasAttribute('data-active') ? [i] : []));
}

describe('gh-carousel', () => {
  afterEach(cleanup);

  it('registers the carousel and its item', () => {
    expect(customElements.get('gh-carousel')).toBe(GhCarousel);
    expect(customElements.get('gh-carousel-item')).toBe(GhCarouselItem);
  });

  it('exposes the carousel region and prev/next controls', async () => {
    const el = await mountCarousel();
    const region = el.shadowRoot?.querySelector('[role="region"]');
    expect(region?.getAttribute('aria-roledescription')).toBe('carousel');
    const controls = buttons(el);
    expect(controls).toHaveLength(2);
    expect(nth(controls, 0).getAttribute('aria-label')).toBe('Previous slide');
    expect(nth(controls, 1).getAttribute('aria-label')).toBe('Next slide');
  });

  it('marks each slide as an APG slide group', async () => {
    const el = await mountCarousel(2);
    const items = el.querySelectorAll('gh-carousel-item');
    expect(items).toHaveLength(2);
    expect(nth(items, 0).getAttribute('role')).toBe('group');
    expect(nth(items, 0).getAttribute('aria-roledescription')).toBe('slide');
  });

  it('reflects orientation and swaps the control icons', async () => {
    const el = await mountCarousel(3, { orientation: 'vertical' });
    await el.updateComplete;
    expect(el.getAttribute('orientation')).toBe('vertical');
    const icons = el.shadowRoot?.querySelectorAll('gh-button.control gh-icon') ?? [];
    expect(nth(icons, 0).getAttribute('name')).toBe('chevron-up');
    expect(nth(icons, 1).getAttribute('name')).toBe('chevron-down');
  });

  it('renders indicator dots (one per slide) when there is more than one slide', async () => {
    const el = await mountCarousel(4);
    expect(dots(el)).toHaveLength(4);
  });

  it('disables Previous at the start of the track and Next at the end', async () => {
    const el = await mountCarousel();
    await stubViewport(el, { scrollLeft: 0, scrollWidth: 900, clientWidth: 300 });
    expect((await control(el, 'Previous slide')).disabled).toBe(true);
    expect((await control(el, 'Next slide')).disabled).toBe(false);

    await stubViewport(el, { scrollLeft: 600 });
    expect((await control(el, 'Previous slide')).disabled).toBe(false);
    expect((await control(el, 'Next slide')).disabled).toBe(true);
  });

  it('keeps updating Previous and Next after it is moved in the document', async () => {
    const el = await mountCarousel();
    el.remove();
    document.body.append(el);
    await el.updateComplete;
    await stubViewport(el, { scrollLeft: 600, scrollWidth: 900, clientWidth: 300 });
    expect((await control(el, 'Previous slide')).disabled).toBe(false);
    expect((await control(el, 'Next slide')).disabled).toBe(true);
  });

  it('updates Previous and Next on a resize after it is moved in the document', async () => {
    vi.stubGlobal('ResizeObserver', ManualResizeObserver);
    try {
      const el = await mountCarousel();
      el.remove();
      document.body.append(el);
      await el.updateComplete;
      setGeometry(viewportOf(el), { scrollLeft: 0, scrollWidth: 900, clientWidth: 300 });
      ManualResizeObserver.resizeAll();
      await el.updateComplete;
      expect((await control(el, 'Next slide')).disabled).toBe(false);
    } finally {
      vi.unstubAllGlobals();
      ManualResizeObserver.observing.clear();
    }
  });

  it('marks the dot of the slide in view as active', async () => {
    const el = await mountCarousel();
    await stubViewport(el, { scrollLeft: 0, scrollWidth: 900, clientWidth: 300 });
    expect(activeDots(el)).toEqual([0]);
    await stubViewport(el, { scrollLeft: 300 });
    expect(activeDots(el)).toEqual([1]);
  });

  it('scrolls the viewport by one step when Next is activated', async () => {
    const el = await mountCarousel();
    const scrollBy = await stubViewport(el, { scrollLeft: 0, scrollWidth: 900, clientWidth: 300 });
    const next = await control(el, 'Next slide');
    expect(next.disabled).toBe(false);
    next.click();
    expect(scrollBy).toHaveBeenCalledWith(
      expect.objectContaining({ left: 300, behavior: 'smooth' }),
    );
  });

  it('scrolls a slide into view when its dot is clicked', async () => {
    const el = await mountCarousel();
    const slide = nth(el.querySelectorAll('gh-carousel-item'), 1);
    const scrollIntoView = vi.fn();
    slide.scrollIntoView = scrollIntoView;
    nth(dots(el), 1).click();
    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ inline: 'start' }));
  });

  it('scrolls along the axis with arrow keys', async () => {
    const el = await mountCarousel();
    const scrollBy = await stubViewport(el, { clientWidth: 200 });
    expect(press(viewportOf(el), 'ArrowRight').defaultPrevented).toBe(true);
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: 200 }));
    press(viewportOf(el), 'ArrowLeft');
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: -200 }));
    expect(press(viewportOf(el), 'ArrowDown').defaultPrevented).toBe(false);
  });

  it('scrolls vertically with ArrowUp and ArrowDown in a vertical carousel', async () => {
    const el = await mountCarousel(3, { orientation: 'vertical' });
    await el.updateComplete;
    const scrollBy = await stubViewport(el, { clientHeight: 150 });
    press(viewportOf(el), 'ArrowDown');
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ top: 150 }));
    press(viewportOf(el), 'ArrowUp');
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ top: -150 }));
    expect(press(viewportOf(el), 'ArrowRight').defaultPrevented).toBe(false);
  });
});
