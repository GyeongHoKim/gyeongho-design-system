import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhAccordion, type GhAccordionItemData } from '../components/accordion.js';
import type { GhAccordionItem } from '../components/accordion-item.js';
import { cleanup, eventDetails, mount, nth, press } from './fixture.js';

const ITEMS: GhAccordionItemData[] = [
  { value: 'a', label: 'Section A', content: 'Body A' },
  { value: 'b', label: 'Section B', content: 'Body B' },
  { value: 'c', label: 'Section C', content: 'Body C' },
];

async function mountAccordion(
  props: Partial<Pick<GhAccordion, 'type' | 'value' | 'items'>> = {},
): Promise<GhAccordion> {
  const el = await mount(new GhAccordion());
  el.items = props.items ?? ITEMS;
  if (props.type) {
    el.type = props.type;
  }
  if (props.value) {
    el.value = props.value;
  }
  await el.updateComplete;
  await Promise.all(itemsOf(el).map((item) => item.updateComplete));
  return el;
}

function itemsOf(el: GhAccordion): GhAccordionItem[] {
  return [...(el.shadowRoot?.querySelectorAll('gh-accordion-item') ?? [])];
}

function itemAt(el: GhAccordion, index: number): GhAccordionItem {
  return nth(itemsOf(el), index);
}

function header(el: GhAccordion, index: number): HTMLButtonElement {
  const button = itemAt(el, index).shadowRoot?.querySelector('button');
  if (!button) {
    throw new Error(`accordion item ${index} has no header button`);
  }
  return button;
}

/** Whether the header of item `index` holds focus. */
function headerHasFocus(el: GhAccordion, index: number): boolean {
  return itemAt(el, index).shadowRoot?.activeElement === header(el, index);
}

async function rendered(el: GhAccordion): Promise<void> {
  await el.updateComplete;
  await Promise.all(itemsOf(el).map((item) => item.updateComplete));
}

describe('gh-accordion', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-accordion')).toBe(GhAccordion);
  });

  it('renders collapsed items by default', async () => {
    const el = await mountAccordion();
    expect(itemsOf(el)).toHaveLength(3);
    for (const i of [0, 1, 2]) {
      expect(header(el, i).getAttribute('aria-expanded')).toBe('false');
    }
  });

  it('dispatches value-change with the open set on toggle', async () => {
    const el = await mountAccordion();
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    header(el, 0).click();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(eventDetails<string[]>(handler)[0]).toEqual(['a']);
  });

  it('opens and then closes an uncontrolled item on repeated clicks', async () => {
    const el = await mountAccordion();
    header(el, 0).click();
    await rendered(el);
    expect(header(el, 0).getAttribute('aria-expanded')).toBe('true');
    header(el, 0).click();
    await rendered(el);
    expect(header(el, 0).getAttribute('aria-expanded')).toBe('false');
  });

  it('requests only the clicked item in controlled single mode', async () => {
    const el = await mountAccordion({ type: 'single', value: ['a'] });
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    header(el, 1).click();
    expect(eventDetails<string[]>(handler)[0]).toEqual(['b']);
  });

  it('collapses the open item when another opens in uncontrolled single mode', async () => {
    const el = await mountAccordion({ type: 'single' });
    header(el, 0).click();
    await rendered(el);
    header(el, 1).click();
    await rendered(el);
    expect(header(el, 0).getAttribute('aria-expanded')).toBe('false');
    expect(header(el, 1).getAttribute('aria-expanded')).toBe('true');
  });

  it('adds to the open set in multiple mode', async () => {
    const el = await mountAccordion({ type: 'multiple', value: ['a'] });
    const handler = vi.fn();
    el.addEventListener('value-change', handler);
    header(el, 1).click();
    expect(eventDetails<string[]>(handler)[0]).toEqual(['a', 'b']);
  });

  describe('keyboard', () => {
    const withDisabledB = ITEMS.map((item) =>
      item.value === 'b' ? { ...item, disabled: true } : item,
    );

    it('moves focus past a disabled header with ArrowDown and wraps with ArrowUp', async () => {
      const el = await mountAccordion({ items: withDisabledB });
      header(el, 0).focus();
      press(header(el, 0), 'ArrowDown');
      expect(headerHasFocus(el, 2)).toBe(true);
      press(header(el, 2), 'ArrowDown');
      expect(headerHasFocus(el, 0)).toBe(true);
      press(header(el, 0), 'ArrowUp');
      expect(headerHasFocus(el, 2)).toBe(true);
    });

    it('moves focus to the first and last enabled headers with Home and End', async () => {
      const el = await mountAccordion({
        items: ITEMS.map((item) => (item.value === 'c' ? { ...item, disabled: true } : item)),
      });
      header(el, 0).focus();
      const end = press(header(el, 0), 'End');
      expect(end.defaultPrevented).toBe(true);
      expect(headerHasFocus(el, 1)).toBe(true);
      press(header(el, 1), 'Home');
      expect(headerHasFocus(el, 0)).toBe(true);
    });

    it('leaves other keys alone', async () => {
      const el = await mountAccordion();
      header(el, 0).focus();
      const event = press(header(el, 0), 'ArrowRight');
      expect(event.defaultPrevented).toBe(false);
      expect(headerHasFocus(el, 0)).toBe(true);
    });
  });
});
