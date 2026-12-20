import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GhCalendar } from '../components/calendar.js';
import { GhDatePicker } from '../components/date-picker.js';
import '../components/form-field.js';
import { toPx } from '../units.js';
import { cssTextOf, declares, paintsWithFullOpacity, ruleBodies } from './css-rules.js';
import { cleanup, controlledBy, mount, press, settle } from './fixture.js';

function trigger(el: GhDatePicker): HTMLButtonElement {
  return el.shadowRoot?.querySelector('button[aria-haspopup="dialog"]') as HTMLButtonElement;
}

function input(el: GhDatePicker): HTMLInputElement {
  return el.shadowRoot?.querySelector('input') as HTMLInputElement;
}

const isExpanded = (el: GhDatePicker) => trigger(el).getAttribute('aria-expanded') === 'true';

/** Select a date the way the popover calendar reports it. */
function pickFromCalendar(el: GhDatePicker, date: string): void {
  el.shadowRoot
    ?.querySelector('gh-calendar')
    ?.dispatchEvent(new CustomEvent('select', { detail: date, bubbles: true, composed: true }));
}

async function mountOpen(init: Partial<GhDatePicker> = {}): Promise<GhDatePicker> {
  const el = await mount(Object.assign(new GhDatePicker(), init));
  input(el).click();
  await el.updateComplete;
  expect(isExpanded(el)).toBe(true);
  return el;
}

describe('gh-date-picker', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-date-picker')).toBe(GhDatePicker);
  });

  it('shows the selected value in a readonly field', async () => {
    const el = await mount(new GhDatePicker());
    el.value = '2024-05-01';
    await el.updateComplete;
    expect(input(el).readOnly).toBe(true);
    expect(input(el).value).toBe('2024-05-01');
  });

  it('puts the disclosure state on the trigger button, not the readonly textbox (GHD-106)', async () => {
    const el = await mount(new GhDatePicker());
    const textbox = input(el);
    const button = trigger(el);
    // `aria-expanded` is not an allowed attribute on a textbox.
    expect(textbox.hasAttribute('aria-expanded')).toBe(false);
    expect(textbox.hasAttribute('aria-haspopup')).toBe(false);
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    const controlled = el.shadowRoot?.getElementById(button.getAttribute('aria-controls') ?? '');
    expect(controlled?.querySelector('gh-calendar')).not.toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    await el.updateComplete;
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('opens a popover calendar on click', async () => {
    const el = await mountOpen();
    expect(isExpanded(el)).toBe(true);
    expect(el.shadowRoot?.querySelector('gh-calendar')).not.toBeNull();
  });

  it('sets the value from a calendar selection and closes', async () => {
    const el = await mountOpen();
    const change = vi.fn();
    el.addEventListener('change', change);
    pickFromCalendar(el, '2024-06-10');
    await el.updateComplete;
    expect(el.value).toBe('2024-06-10');
    expect(change).toHaveBeenCalledTimes(1);
    expect(isExpanded(el)).toBe(false);
  });

  it('closes on Escape', async () => {
    const el = await mountOpen();
    const event = press(input(el), 'Escape');
    await el.updateComplete;
    expect(event.defaultPrevented).toBe(true);
    expect(isExpanded(el)).toBe(false);
  });

  it('closes on a pointerdown outside', async () => {
    const el = await mountOpen();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(isExpanded(el)).toBe(false);
  });

  it('stays open on a pointerdown inside', async () => {
    const el = await mountOpen();
    el.shadowRoot
      ?.querySelector('gh-calendar')
      ?.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(isExpanded(el)).toBe(true);
  });

  it('hangs the calendar below the field by the xs spacing', async () => {
    const el = await mountOpen();
    await settle(el);
    // jsdom lays the field out as an empty box at the origin.
    expect(controlledBy(el, trigger(el)).style.top).toBe(`${toPx(tokens.sys.spacing.xs)}px`);
  });

  it('associates with a form', async () => {
    const form = document.createElement('form');
    const el = new GhDatePicker();
    el.name = 'date';
    form.append(el);
    document.body.append(form);
    await el.updateComplete;
    expect(el.form).toBe(form);
  });

  it('goes back to its first value when the form resets', async () => {
    const form = document.createElement('form');
    const el = Object.assign(new GhDatePicker(), { name: 'date', value: '2024-01-01' });
    form.append(el);
    document.body.append(form);
    await el.updateComplete;
    input(el).click();
    await el.updateComplete;
    pickFromCalendar(el, '2024-06-10');
    await el.updateComplete;
    // jsdom does not call form-associated callbacks, so call the one form.reset() would.
    el.formResetCallback();
    await el.updateComplete;
    expect(el.value).toBe('2024-01-01');
    expect(input(el).value).toBe('2024-01-01');
  });

  it('disables its controls and closes when a fieldset disables it', async () => {
    const el = await mountOpen();
    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(input(el).disabled).toBe(true);
    expect(trigger(el).disabled).toBe(true);
    expect(isExpanded(el)).toBe(false);
  });

  // gh-form-field names its slotted control with aria-label/aria-description on
  // the host and hides its own visible label, so the inner input must take them (GHD-106).
  it('names the inner input through a wrapping gh-form-field', async () => {
    const field = document.createElement('gh-form-field');
    field.setAttribute('label', 'Role');
    field.setAttribute('helper-text', 'Who can edit');
    field.appendChild(new GhDatePicker());
    await mount(field);
    const el = field.querySelector('gh-date-picker') as GhDatePicker;
    await el.updateComplete;
    const control = el.shadowRoot?.querySelector('input');
    expect(control?.getAttribute('aria-label')).toBe('Role');
    expect(control?.getAttribute('aria-description')).toBe('Who can edit');
    field.setAttribute('label', 'Team role');
    field.removeAttribute('helper-text');
    await (field as HTMLElement & { updateComplete: Promise<boolean> }).updateComplete;
    await el.updateComplete;
    expect(control?.getAttribute('aria-label')).toBe('Team role');
    expect(control?.hasAttribute('aria-description')).toBe(false);
  });

  describe('enabled colours', () => {
    const css = cssTextOf(GhDatePicker.styles);

    it.each(['input', '.trigger'])('paints `%s` with --comp-datePicker-text-value', (selector) => {
      expect(declares(css, selector, 'color', '--comp-datePicker-text-value')).toBe(true);
    });

    it('paints the placeholder with --comp-datePicker-text-placeholder', () => {
      expect(
        paintsWithFullOpacity(css, 'input::placeholder', '--comp-datePicker-text-placeholder'),
      ).toBe(true);
    });

    it('fills the field with --comp-datePicker-field-bg-default', () => {
      expect(declares(css, '.sketch-fill', 'fill', '--comp-datePicker-field-bg-default')).toBe(
        true,
      );
    });
  });

  // Disabled uses the disabled tokens, as on React, React Native and the other fields.
  describe('disabled (GHD-144)', () => {
    const css = cssTextOf(GhDatePicker.styles);

    it('does not fade the host with opacity', () => {
      expect(ruleBodies(css, ':host([disabled])').join('')).not.toMatch(/opacity/);
    });

    it('outlines the field with --comp-datePicker-field-stroke-disabled', () => {
      expect(
        declares(css, ':host([disabled])', 'color', '--comp-datePicker-field-stroke-disabled'),
      ).toBe(true);
    });

    it('fills the field with --comp-datePicker-field-bg-disabled', () => {
      expect(
        declares(
          css,
          ':host([disabled]) .sketch-fill',
          'fill',
          '--comp-datePicker-field-bg-disabled',
        ),
      ).toBe(true);
    });

    it.each(['input:disabled', '.trigger:disabled'])(
      'paints `%s` with --comp-datePicker-text-disabled',
      (selector) => {
        expect(declares(css, selector, 'color', '--comp-datePicker-text-disabled')).toBe(true);
        expect(ruleBodies(css, selector).join('')).toMatch(/cursor:\s*not-allowed/);
      },
    );

    it('paints `input:disabled::placeholder` with --comp-datePicker-text-disabled', () => {
      expect(
        paintsWithFullOpacity(
          css,
          'input:disabled::placeholder',
          '--comp-datePicker-text-disabled',
        ),
      ).toBe(true);
    });
  });

  describe('disabling while open (GHD-145)', () => {
    it('closes the calendar and stays closed when re-enabled', async () => {
      const el = await mountOpen();
      el.disabled = true;
      await el.updateComplete;
      expect(isExpanded(el)).toBe(false);
      el.disabled = false;
      await el.updateComplete;
      expect(isExpanded(el)).toBe(false);
    });

    it('ignores a day clicked before the calendar closes', async () => {
      const el = await mountOpen({ value: '2024-06-01' });
      const change = vi.fn();
      el.addEventListener('change', change);
      const calendar = el.shadowRoot?.querySelector('gh-calendar') as GhCalendar;
      await calendar.updateComplete;
      const day = [...(calendar.shadowRoot?.querySelectorAll('button') ?? [])].find(
        (button) => button.textContent?.trim() === '10',
      ) as HTMLButtonElement;
      el.disabled = true;
      day.click();
      await el.updateComplete;
      expect(el.value).toBe('2024-06-01');
      expect(change).not.toHaveBeenCalled();
      // The calendar selects the day itself, so it must go back to the field's date.
      expect(calendar.value).toBe('2024-06-01');
    });

    it('does not position a calendar that was disabled before it was shown', async () => {
      const el = await mount(new GhDatePicker());
      const listen = vi.spyOn(window, 'addEventListener');
      input(el).click();
      el.disabled = true;
      await el.updateComplete;
      await new Promise((resolve) => setTimeout(resolve));
      const events = listen.mock.calls.map(([type]) => type);
      listen.mockRestore();
      expect(isExpanded(el)).toBe(false);
      expect(events).not.toContain('resize');
    });
  });
});
