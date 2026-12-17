import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GhCalendar } from '../components/calendar.js';
import { GhDatePicker } from '../components/date-picker.js';
import '../components/form-field.js';
import { cssTextOf, declares, paintsWithFullOpacity, ruleBodies } from './css-rules.js';
import { cleanup, mount } from './fixture.js';

describe('gh-date-picker', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-date-picker')).toBe(GhDatePicker);
  });

  it('shows the selected value in a readonly field', async () => {
    const el = await mount(new GhDatePicker());
    el.value = '2024-05-01';
    await el.updateComplete;
    const input = el.shadowRoot?.querySelector('input') as HTMLInputElement;
    expect(input.readOnly).toBe(true);
    expect(input.value).toBe('2024-05-01');
  });

  it('puts the disclosure state on the trigger button, not the readonly textbox (GHD-106)', async () => {
    const el = await mount(new GhDatePicker());
    const input = el.shadowRoot?.querySelector('input') as HTMLInputElement;
    const trigger = el.shadowRoot?.querySelector('button.trigger') as HTMLButtonElement;
    const popoverId = el.shadowRoot?.querySelector('.popover')?.id;
    // `aria-expanded` is not an allowed attribute on a textbox.
    expect(input.hasAttribute('aria-expanded')).toBe(false);
    expect(input.hasAttribute('aria-haspopup')).toBe(false);
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-controls')).toBe(popoverId);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.click();
    await el.updateComplete;
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('opens a popover calendar on click', async () => {
    const el = await mount(new GhDatePicker());
    (el.shadowRoot?.querySelector('input') as HTMLInputElement).click();
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.popover')?.classList.contains('open')).toBe(true);
    expect(el.shadowRoot?.querySelector('gh-calendar')).not.toBeNull();
  });

  it('sets the value from a calendar selection and closes', async () => {
    const el = await mount(new GhDatePicker());
    (el.shadowRoot?.querySelector('input') as HTMLInputElement).click();
    await el.updateComplete;
    const change = vi.fn();
    el.addEventListener('change', change);
    el.shadowRoot
      ?.querySelector('gh-calendar')
      ?.dispatchEvent(
        new CustomEvent('select', { detail: '2024-06-10', bubbles: true, composed: true }),
      );
    await el.updateComplete;
    expect(el.value).toBe('2024-06-10');
    expect(change).toHaveBeenCalledTimes(1);
    expect(el.shadowRoot?.querySelector('.popover')?.classList.contains('open')).toBe(false);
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

  // React and React Native use the disabled tokens, like every other field;
  // gh-date-picker used to fade the host instead.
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
    const isOpen = (el: GhDatePicker) =>
      el.shadowRoot?.querySelector('.popover')?.classList.contains('open');
    const expanded = (el: GhDatePicker) =>
      el.shadowRoot?.querySelector('.trigger')?.getAttribute('aria-expanded');
    const mountOpen = async (value = '') => {
      const el = await mount(Object.assign(new GhDatePicker(), { value }));
      (el.shadowRoot?.querySelector('input') as HTMLInputElement).click();
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      return el;
    };

    it('closes the calendar and stays closed when re-enabled', async () => {
      const el = await mountOpen();
      el.disabled = true;
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
      expect(expanded(el)).toBe('false');
      el.disabled = false;
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
    });

    it('ignores a day clicked before the calendar closes', async () => {
      const el = await mountOpen('2024-06-01');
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
      (el.shadowRoot?.querySelector('input') as HTMLInputElement).click();
      el.disabled = true;
      await el.updateComplete;
      await new Promise((resolve) => setTimeout(resolve));
      const events = listen.mock.calls.map(([type]) => type);
      listen.mockRestore();
      expect(isOpen(el)).toBe(false);
      expect(events).not.toContain('resize');
    });
  });
});
