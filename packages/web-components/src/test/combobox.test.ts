import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhCombobox } from '../components/combobox.js';
import '../components/form-field.js';
import { cssTextOf, declares, paintsWithFullOpacity, ruleBodies } from './css-rules.js';
import { cleanup, mount } from './fixture.js';

const OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
];

async function mountCombobox(): Promise<GhCombobox> {
  const el = await mount(new GhCombobox());
  el.options = OPTIONS;
  el.label = 'Fruit';
  await el.updateComplete;
  return el;
}

function input(el: GhCombobox): HTMLInputElement {
  return el.shadowRoot?.querySelector('input') as HTMLInputElement;
}

describe('gh-combobox', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-combobox')).toBe(GhCombobox);
  });

  it('exposes combobox semantics', async () => {
    const el = await mountCombobox();
    expect(input(el).getAttribute('role')).toBe('combobox');
    expect(input(el).getAttribute('aria-autocomplete')).toBe('list');
    expect(input(el).getAttribute('aria-expanded')).toBe('false');
  });

  it('filters options as the user types', async () => {
    const el = await mountCombobox();
    const field = input(el);
    field.value = 'ch';
    field.dispatchEvent(new Event('input'));
    await el.updateComplete;
    await el.updateComplete;
    const options = el.shadowRoot
      ?.querySelector('gh-select-listbox')
      ?.shadowRoot?.querySelectorAll('[role="option"]');
    expect(options?.length).toBe(1);
    expect(options?.[0]?.textContent?.trim()).toBe('Cherry');
  });

  it('selects the highlighted option with Enter', async () => {
    const el = await mountCombobox();
    const handler = vi.fn();
    el.addEventListener('change', handler);
    const field = input(el);
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await el.updateComplete;
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await el.updateComplete;
    expect(el.value).toBe('apple');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape', async () => {
    const el = await mountCombobox();
    const field = input(el);
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await el.updateComplete;
    expect(field.getAttribute('aria-expanded')).toBe('true');
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await el.updateComplete;
    expect(field.getAttribute('aria-expanded')).toBe('false');
  });

  // gh-form-field names its slotted control with aria-label/aria-description on
  // the host and hides its own visible label, so the inner input must take them (GHD-106).
  it('names the inner input through a wrapping gh-form-field', async () => {
    const field = document.createElement('gh-form-field');
    field.setAttribute('label', 'Role');
    field.setAttribute('helper-text', 'Who can edit');
    field.appendChild(new GhCombobox());
    await mount(field);
    const el = field.querySelector('gh-combobox') as GhCombobox;
    await el.updateComplete;
    const control = el.shadowRoot?.querySelector('input[role="combobox"]');
    expect(control?.getAttribute('aria-label')).toBe('Role');
    expect(control?.getAttribute('aria-description')).toBe('Who can edit');
    field.setAttribute('label', 'Team role');
    field.removeAttribute('helper-text');
    await (field as HTMLElement & { updateComplete: Promise<boolean> }).updateComplete;
    await el.updateComplete;
    expect(control?.getAttribute('aria-label')).toBe('Team role');
    expect(control?.hasAttribute('aria-description')).toBe(false);
  });

  describe('visible label (GHD-114)', () => {
    const labelOf = (el: GhCombobox): HTMLLabelElement | null =>
      el.shadowRoot?.querySelector('label') ?? null;
    const listboxName = (el: GhCombobox): string | undefined =>
      el.shadowRoot?.querySelector('gh-select-listbox')?.listboxLabel;

    it('shows the label above the field and names the input with it', async () => {
      const el = await mountCombobox();
      const label = labelOf(el);
      expect(label?.textContent?.trim()).toBe('Fruit');
      expect(label?.control).toBe(input(el));
      expect(label?.nextElementSibling?.classList.contains('field')).toBe(true);
      expect(input(el).hasAttribute('aria-label')).toBe(false);
      expect(listboxName(el)).toBe('Fruit');
    });

    it('prefers the visible label over a host aria-label', async () => {
      const el = await mountCombobox();
      el.setAttribute('aria-label', 'Other');
      await el.updateComplete;
      expect(input(el).hasAttribute('aria-label')).toBe(false);
      expect(listboxName(el)).toBe('Fruit');
    });

    it('renders no label without one, and forwards the host aria-label', async () => {
      const el = new GhCombobox();
      el.setAttribute('aria-label', 'Fruit');
      await mount(el);
      expect(labelOf(el)).toBeNull();
      expect(input(el).getAttribute('aria-label')).toBe('Fruit');
      expect(listboxName(el)).toBe('Fruit');
    });

    it('gives each combobox its own input id', async () => {
      const first = await mountCombobox();
      const second = await mountCombobox();
      expect(input(first).id).not.toBe('');
      expect(input(first).id).not.toBe(input(second).id);
    });

    it('shows only the field label inside a gh-form-field', async () => {
      const field = document.createElement('gh-form-field');
      field.setAttribute('label', 'Role');
      field.append(new GhCombobox());
      await mount(field);
      const el = field.querySelector('gh-combobox') as GhCombobox;
      await el.updateComplete;
      expect(labelOf(el)).toBeNull();
    });

    it('paints the label like the other fields', () => {
      const css = cssTextOf(GhCombobox.styles);
      expect(declares(css, 'label', 'color', '--sys-color-text-secondary')).toBe(true);
      expect(declares(css, 'label', 'font-size', '--sys-typography-label-fontSize')).toBe(true);
    });
  });

  describe('placeholder colour (GHD-108)', () => {
    const css = cssTextOf(GhCombobox.styles);

    it('paints `input::placeholder` with --comp-combobox-text-placeholder', () => {
      expect(
        paintsWithFullOpacity(css, 'input::placeholder', '--comp-combobox-text-placeholder'),
      ).toBe(true);
    });
  });

  describe('enabled colours', () => {
    const css = cssTextOf(GhCombobox.styles);

    it('paints the value with --comp-combobox-text-value', () => {
      expect(declares(css, 'input', 'color', '--comp-combobox-text-value')).toBe(true);
    });

    it('fills the field with --comp-combobox-bg-default', () => {
      expect(declares(css, '.sketch-fill', 'fill', '--comp-combobox-bg-default')).toBe(true);
    });
  });

  // React and React Native show a disabled combobox with the disabled tokens,
  // like gh-input and gh-select; gh-combobox used to fade the host instead.
  describe('disabled (GHD-110)', () => {
    const css = cssTextOf(GhCombobox.styles);

    it('does not fade the host with opacity', () => {
      expect(ruleBodies(css, ':host([disabled])').join('')).not.toMatch(/opacity/);
    });

    it('outlines the field with --comp-combobox-stroke-disabled', () => {
      expect(declares(css, ':host([disabled])', 'color', '--comp-combobox-stroke-disabled')).toBe(
        true,
      );
    });

    it('fills the field with --comp-combobox-bg-disabled', () => {
      expect(
        declares(css, ':host([disabled]) .sketch-fill', 'fill', '--comp-combobox-bg-disabled'),
      ).toBe(true);
    });

    it('paints the value with --comp-combobox-text-disabled', () => {
      expect(declares(css, 'input:disabled', 'color', '--comp-combobox-text-disabled')).toBe(true);
    });

    it('paints `input:disabled::placeholder` with --comp-combobox-text-disabled', () => {
      expect(
        paintsWithFullOpacity(css, 'input:disabled::placeholder', '--comp-combobox-text-disabled'),
      ).toBe(true);
    });

    it('closes the listbox when it becomes disabled while open', async () => {
      const el = await mountCombobox();
      const field = input(el);
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      await el.updateComplete;
      expect(field.getAttribute('aria-expanded')).toBe('true');
      el.disabled = true;
      await el.updateComplete;
      await el.updateComplete;
      expect(field.getAttribute('aria-expanded')).toBe('false');
      expect(el.shadowRoot?.querySelector('gh-select-listbox')?.hasAttribute('open')).toBe(false);
    });

    it('restores the selected label and drops the typed filter when disabled mid-search', async () => {
      const el = await mountCombobox();
      el.value = 'apple';
      await el.updateComplete;
      // `updated()` copies the selected label into the query, which renders next.
      await el.updateComplete;
      const field = input(el);
      expect(field.value).toBe('Apple');
      field.value = 'Ban';
      field.dispatchEvent(new Event('input'));
      await el.updateComplete;
      el.disabled = true;
      await el.updateComplete;
      expect(field.value).toBe('Apple');
      el.disabled = false;
      await el.updateComplete;
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      await el.updateComplete;
      await el.updateComplete;
      // The abandoned `Ban` filter is gone: the list filters by the selected
      // label, as it does after any selection.
      const labels = [
        ...(el.shadowRoot
          ?.querySelector('gh-select-listbox')
          ?.shadowRoot?.querySelectorAll('[role="option"]') ?? []),
      ].map((option) => option.textContent?.trim());
      expect(labels).toEqual(['Apple']);
    });

    it('restores the label when an input listener disables it before the next render', async () => {
      const el = await mountCombobox();
      el.value = 'apple';
      await el.updateComplete;
      await el.updateComplete;
      const field = input(el);
      el.addEventListener('input', () => {
        el.disabled = true;
      });
      field.value = 'Ban';
      field.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      await el.updateComplete;
      expect(field.value).toBe('Apple');
    });

    it('clears an uncommitted query when disabled with no selection', async () => {
      const el = await mountCombobox();
      const field = input(el);
      field.value = 'Ban';
      field.dispatchEvent(new Event('input'));
      await el.updateComplete;
      el.disabled = true;
      await el.updateComplete;
      expect(field.value).toBe('');
    });

    it('does not commit an option while disabled', async () => {
      const el = await mountCombobox();
      const handler = vi.fn();
      el.addEventListener('change', handler);
      el.disabled = true;
      await el.updateComplete;
      el.shadowRoot
        ?.querySelector('gh-select-listbox')
        ?.dispatchEvent(new CustomEvent('option-select', { detail: { value: 'banana' } }));
      await el.updateComplete;
      expect(el.value).toBe('');
      expect(handler).not.toHaveBeenCalled();
    });

    it('reflects the disabled attribute and disables the inner input', async () => {
      const el = await mountCombobox();
      el.disabled = true;
      await el.updateComplete;
      expect(el.hasAttribute('disabled')).toBe(true);
      expect(input(el).disabled).toBe(true);
    });
  });
});
