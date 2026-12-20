import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhCalendar } from '../components/calendar.js';
import { cleanup, eventDetails, mount, press } from './fixture.js';

async function mountCalendar(value = '2024-03-15'): Promise<GhCalendar> {
  const el = new GhCalendar();
  el.value = value;
  await mount(el);
  return el;
}

function title(el: GhCalendar): string {
  return el.shadowRoot?.querySelector('[aria-live="polite"]')?.textContent?.trim() ?? '';
}

function selectedDay(el: GhCalendar): HTMLElement | null {
  return el.shadowRoot?.querySelector('[role="gridcell"][aria-selected="true"] button') ?? null;
}

/** The date of the one day cell in the tab order (the roving tabindex). */
function tabStopDate(el: GhCalendar): string | undefined {
  return el.shadowRoot?.querySelector<HTMLElement>('[role="gridcell"] [tabindex="0"]')?.dataset
    .date;
}

function grid(el: GhCalendar): HTMLElement {
  const table = el.shadowRoot?.querySelector<HTMLElement>('[role="grid"]');
  if (!table) {
    throw new Error('gh-calendar rendered no grid');
  }
  return table;
}

function navButton(el: GhCalendar, label: 'Previous month' | 'Next month'): HTMLButtonElement {
  const button = el.shadowRoot?.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
  if (!button) {
    throw new Error(`gh-calendar has no "${label}" button`);
  }
  return button;
}

describe('gh-calendar', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-calendar')).toBe(GhCalendar);
  });

  it('renders a grid for the selected month', async () => {
    const el = await mountCalendar();
    expect(title(el)).toBe('March 2024');
    // Six weeks of seven days, so the grid height does not jump between months.
    expect(el.shadowRoot?.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
  });

  it('marks the selected day and gives it the roving tabindex', async () => {
    const el = await mountCalendar();
    expect(selectedDay(el)?.dataset.date).toBe('2024-03-15');
    expect(tabStopDate(el)).toBe('2024-03-15');
  });

  it('selects a day on click and dispatches select', async () => {
    const el = await mountCalendar();
    const handler = vi.fn();
    el.addEventListener('select', handler);
    el.shadowRoot?.querySelector<HTMLElement>('[data-date="2024-03-20"]')?.click();
    await el.updateComplete;
    expect(el.value).toBe('2024-03-20');
    expect(selectedDay(el)?.dataset.date).toBe('2024-03-20');
    expect(eventDetails<string>(handler)[0]).toBe('2024-03-20');
  });

  it('changes month with the nav buttons', async () => {
    const el = await mountCalendar();
    navButton(el, 'Next month').click();
    await el.updateComplete;
    expect(title(el)).toBe('April 2024');
    // The tab stop follows into the visible month, or the grid would leave the tab order.
    expect(tabStopDate(el)).toBe('2024-04-15');
    navButton(el, 'Previous month').click();
    navButton(el, 'Previous month').click();
    await el.updateComplete;
    expect(title(el)).toBe('February 2024');
  });

  it('clamps the tab stop to the last day of a shorter month', async () => {
    const el = await mountCalendar('2024-01-31');
    navButton(el, 'Next month').click();
    await el.updateComplete;
    expect(tabStopDate(el)).toBe('2024-02-29');
  });

  // 2024-03-15 is a Friday; weeks start on Sunday.
  it.each([
    ['ArrowLeft', '2024-03-14'],
    ['ArrowRight', '2024-03-16'],
    ['ArrowUp', '2024-03-08'],
    ['ArrowDown', '2024-03-22'],
    ['Home', '2024-03-10'],
    ['End', '2024-03-16'],
    ['PageUp', '2024-02-15'],
    ['PageDown', '2024-04-15'],
  ])('moves focus with %s to %s', async (key, expected) => {
    const el = await mountCalendar();
    const event = press(grid(el), key);
    await el.updateComplete;
    expect(event.defaultPrevented).toBe(true);
    expect(tabStopDate(el)).toBe(expected);
    expect((el.shadowRoot?.activeElement as HTMLElement | null)?.dataset.date).toBe(expected);
  });

  it('shows the next month when focus moves past the last day', async () => {
    const el = await mountCalendar('2024-03-31');
    press(grid(el), 'ArrowRight');
    await el.updateComplete;
    expect(title(el)).toBe('April 2024');
    expect(tabStopDate(el)).toBe('2024-04-01');
  });

  it.each(['Enter', ' '])('selects the focused date with %j', async (key) => {
    const el = await mountCalendar();
    const handler = vi.fn();
    el.addEventListener('select', handler);
    press(grid(el), 'ArrowRight');
    await el.updateComplete;
    press(grid(el), key);
    await el.updateComplete;
    expect(eventDetails<string>(handler)).toEqual(['2024-03-16']);
    expect(selectedDay(el)?.dataset.date).toBe('2024-03-16');
  });

  it('leaves other keys alone', async () => {
    const el = await mountCalendar();
    expect(press(grid(el), 'a').defaultPrevented).toBe(false);
  });
});
