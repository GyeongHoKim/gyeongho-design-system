import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhCombobox } from '../components/combobox.js';
import '../components/form-field.js';
import { toPx } from '@ghds/core';
import { cssTextOf, declares, paintsWithFullOpacity, ruleBodies } from './css-rules.js';
import { cleanup, mount, pointerDown, setSize, settle } from './fixture.js';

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

/** The options the list shows, by label. */
function optionLabels(el: GhCombobox): (string | undefined)[] {
  return [...(el.shadowRoot?.querySelectorAll('[role="option"]') ?? [])].map((option) =>
    option.textContent?.trim(),
  );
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
    const options = el.shadowRoot?.querySelectorAll('[role="option"]');
    expect(options?.length).toBe(1);
    expect(options?.[0]?.textContent?.trim()).toBe('Cherry');
  });

  it('ignores spaces around the query', async () => {
    const el = await mountCombobox();
    const field = input(el);
    field.value = 'ch ';
    field.dispatchEvent(new Event('input'));
    await el.updateComplete;
    await el.updateComplete;
    expect(optionLabels(el)).toEqual(['Cherry']);
  });

  it('points to no option before one is highlighted, even with an empty-value option (GHD-127)', async () => {
    const el = await mountCombobox();
    el.options = [{ value: '', label: 'Choose', disabled: true }, ...OPTIONS];
    input(el).click();
    await el.updateComplete;
    expect(input(el).getAttribute('aria-expanded')).toBe('true');
    expect(input(el).hasAttribute('aria-activedescendant')).toBe(false);
  });

  it('stays open on a pointerdown on one of its options', async () => {
    const el = await mountCombobox();
    input(el).click();
    await el.updateComplete;
    pointerDown(el.shadowRoot?.querySelector('[role="option"]') as HTMLElement);
    await el.updateComplete;
    expect(input(el).getAttribute('aria-expanded')).toBe('true');
  });

  it('hangs the list below the field by the xs spacing, at least as wide as the field', async () => {
    const el = await mountCombobox();
    // jsdom's viewport has no height, so a taller field would flip the list above it.
    await setSize(el, 160, 0);
    input(el).click();
    await settle(el);
    const list = el.shadowRoot?.querySelector('gh-select-listbox') as HTMLElement;
    expect(list.style.top).toBe(`${toPx(tokens.sys.spacing.xs)}px`);
    expect(list.style.minWidth).toBe('160px');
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

  describe('filtering only what the user types (GHD-116)', () => {
    /** Two passes: the host's `updated()` can request another render, and the list renders after it. */
    async function settled(el: GhCombobox): Promise<void> {
      await el.updateComplete;
      await el.updateComplete;
      await el.shadowRoot?.querySelector('gh-select-listbox')?.updateComplete;
    }

    async function press(el: GhCombobox, key: string): Promise<void> {
      input(el).dispatchEvent(new KeyboardEvent('keydown', { key }));
      await settled(el);
    }

    async function type(el: GhCombobox, text: string): Promise<void> {
      input(el).value = text;
      input(el).dispatchEvent(new Event('input'));
      await settled(el);
    }

    const highlighted = (el: GhCombobox): string | undefined =>
      el.shadowRoot?.querySelector('[data-highlighted]')?.id.split('-option-')[1];

    /** Types to find `Banana` and picks it. Focus stays on the input, so the list stays closed. */
    async function pickBanana(): Promise<GhCombobox> {
      const el = await mountCombobox();
      input(el).focus();
      await type(el, 'ban');
      await press(el, 'Enter');
      expect(el.value).toBe('banana');
      expect(input(el).value).toBe('Banana');
      expect(input(el).getAttribute('aria-expanded')).toBe('false');
      return el;
    }

    it('shows every option when reopened after a selection', async () => {
      const el = await pickBanana();
      await press(el, 'ArrowDown');
      expect(optionLabels(el)).toEqual(['Apple', 'Banana', 'Cherry']);
    });

    it('shows every option when opened with a value set from outside', async () => {
      const el = await mountCombobox();
      el.value = 'banana';
      await settled(el);
      await press(el, 'ArrowDown');
      expect(optionLabels(el)).toEqual(['Apple', 'Banana', 'Cherry']);
    });

    it('highlights the selected option when reopened, so Enter keeps it', async () => {
      const el = await pickBanana();
      await press(el, 'ArrowDown');
      expect(highlighted(el)).toBe('banana');
      await press(el, 'Enter');
      expect(el.value).toBe('banana');
    });

    it('starts from the selected option when a click opened the list', async () => {
      const el = await mountCombobox();
      el.value = 'banana';
      await settled(el);
      input(el).click();
      await settled(el);
      expect(input(el).getAttribute('aria-expanded')).toBe('true');
      await press(el, 'ArrowDown');
      expect(highlighted(el)).toBe('banana');
    });

    it('starts from the current value after the page changed it', async () => {
      const el = await pickBanana();
      input(el).blur();
      el.value = 'apple';
      await settled(el);
      input(el).click();
      await settled(el);
      await press(el, 'ArrowDown');
      expect(highlighted(el)).toBe('apple');
    });

    it('forgets the highlight of an unfinished search', async () => {
      const el = await pickBanana();
      await type(el, 'ch');
      input(el).blur();
      input(el).click();
      await settled(el);
      await press(el, 'Enter');
      expect(el.value).toBe('banana');
    });

    it('starts from the first option when the selected one cannot be highlighted', async () => {
      const el = await mountCombobox();
      el.options = OPTIONS.map((o) => ({ ...o, disabled: o.value === 'banana' }));
      el.value = 'banana';
      await settled(el);
      await press(el, 'ArrowDown');
      expect(highlighted(el)).toBe('apple');
    });

    it('filters again once the user types after a selection', async () => {
      const el = await pickBanana();
      await type(el, 'ch');
      expect(optionLabels(el)).toEqual(['Cherry']);
      expect(highlighted(el)).toBe('cherry');
    });

    it('drops an unfinished search when closed with Escape', async () => {
      const el = await pickBanana();
      await type(el, 'ch');
      await press(el, 'Escape');
      expect(input(el).value).toBe('Banana');
      await press(el, 'ArrowDown');
      expect(optionLabels(el)).toEqual(['Apple', 'Banana', 'Cherry']);
    });

    it('drops an unfinished search when the focus leaves', async () => {
      const el = await pickBanana();
      await type(el, 'ch');
      input(el).blur();
      await settled(el);
      expect(input(el).getAttribute('aria-expanded')).toBe('false');
      expect(input(el).value).toBe('Banana');
    });

    it('keeps the search when a Tab keydown does not move focus, as in an IME (GHD-134)', async () => {
      const el = await pickBanana();
      await type(el, 'ch');
      await press(el, 'Tab');
      expect(input(el).getAttribute('aria-expanded')).toBe('true');
      expect(input(el).value).toBe('ch');
    });

    it('stops watching the list once closed, also after the focus left and came back (GHD-134)', async () => {
      const watching = new Set<unknown>();
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe(): void {
            watching.add(this);
          }
          unobserve(): void {}
          disconnect(): void {
            watching.delete(this);
          }
        },
      );
      try {
        const el = await mountCombobox();
        // The sketched borders always watch their size.
        const closed = watching.size;
        input(el).focus();
        input(el).click();
        await settled(el);
        expect(watching.size).toBeGreaterThan(closed);
        // All of this happens before the next render, which then sees an open list as before.
        input(el).blur();
        input(el).focus();
        input(el).click();
        await settled(el);
        await press(el, 'Escape');
        expect(watching.size).toBe(closed);
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('keeps the search when only the window loses focus (GHD-134)', async () => {
      const el = await pickBanana();
      await type(el, 'ch');
      // The input stays the active element, unlike when the focus moves on.
      input(el).dispatchEvent(new FocusEvent('blur'));
      await settled(el);
      expect(input(el).getAttribute('aria-expanded')).toBe('true');
      expect(input(el).value).toBe('ch');
    });

    it.each([{ isComposing: true }, { keyCode: 229 }])(
      'leaves Enter and Escape to the IME with %o (GHD-134)',
      async (composing) => {
        const el = await pickBanana();
        await type(el, 'ch');
        for (const key of ['Enter', 'Escape']) {
          const event = new KeyboardEvent('keydown', { key, cancelable: true, ...composing });
          input(el).dispatchEvent(event);
          await settled(el);
          expect(event.defaultPrevented).toBe(false);
          expect(input(el).getAttribute('aria-expanded')).toBe('true');
          expect(input(el).value).toBe('ch');
          expect(el.value).toBe('banana');
        }
        await press(el, 'Enter');
        expect(el.value).toBe('cherry');
      },
    );

    it('drops an unfinished search on a press outside', async () => {
      const el = await pickBanana();
      await type(el, 'ch');
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
      await settled(el);
      expect(input(el).getAttribute('aria-expanded')).toBe('false');
      expect(input(el).value).toBe('Banana');
    });

    it('empties the field when an unfinished search closes with nothing selected', async () => {
      const el = await mountCombobox();
      await type(el, 'ban');
      await press(el, 'Escape');
      expect(input(el).value).toBe('');
    });

    it('shows every option after a form reset', async () => {
      const el = await mountCombobox();
      await type(el, 'ban');
      el.formResetCallback();
      await settled(el);
      expect(input(el).value).toBe('');
      expect(optionLabels(el)).toEqual(['Apple', 'Banana', 'Cherry']);
    });
  });

  describe('opening the list (GHD-135)', () => {
    const expanded = async (el: GhCombobox): Promise<string | null> => {
      await el.updateComplete;
      return input(el).getAttribute('aria-expanded');
    };

    it('stays closed when the field only gets the focus', async () => {
      const el = await mountCombobox();
      input(el).focus();
      expect(await expanded(el)).toBe('false');
    });

    it('opens on a click, also after Escape while the focus stays', async () => {
      const el = await mountCombobox();
      input(el).focus();
      input(el).click();
      expect(await expanded(el)).toBe('true');
      input(el).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(await expanded(el)).toBe('false');
      input(el).click();
      expect(await expanded(el)).toBe('true');
    });

    it('opens on the click that a `<label for>` outside sends to the host', async () => {
      const el = await mountCombobox();
      el.click();
      expect(await expanded(el)).toBe('true');
      // Without the focus, the keys would go elsewhere and leaving could not close the list.
      expect(el.shadowRoot?.activeElement).toBe(input(el));
    });

    it('stays closed when an option is clicked', async () => {
      const el = await mountCombobox();
      input(el).click();
      await el.updateComplete;
      el.shadowRoot?.querySelector<HTMLElement>('[role="option"]')?.click();
      expect(el.value).toBe('apple');
      expect(await expanded(el)).toBe('false');
    });

    it('stays closed on a click while disabled', async () => {
      const el = await mountCombobox();
      el.disabled = true;
      await el.updateComplete;
      el.click();
      expect(await expanded(el)).toBe('false');
    });
  });

  describe('text of the field (GHD-133)', () => {
    async function mountApple(): Promise<GhCombobox> {
      const el = await mountCombobox();
      el.value = 'apple';
      await el.updateComplete;
      return el;
    }

    it('shows the label of a value set from outside in the same update', async () => {
      const el = await mountApple();
      expect(input(el).value).toBe('Apple');
      el.value = 'banana';
      await el.updateComplete;
      expect(input(el).value).toBe('Banana');
    });

    it('is empty when the page empties the value', async () => {
      const el = await mountApple();
      el.value = '';
      await el.updateComplete;
      await el.updateComplete;
      expect(input(el).value).toBe('');
    });

    it('shows the selected label when the options load after the value', async () => {
      const el = await mount(new GhCombobox());
      el.value = 'banana';
      await el.updateComplete;
      expect(input(el).value).toBe('');
      el.options = OPTIONS;
      await el.updateComplete;
      await el.updateComplete;
      expect(input(el).value).toBe('Banana');
    });

    it('keeps what the user is typing, and shows the new label once the search closes', async () => {
      const el = await mountApple();
      input(el).value = 'ch';
      input(el).dispatchEvent(new Event('input'));
      await el.updateComplete;
      el.value = 'banana';
      await el.updateComplete;
      await el.updateComplete;
      expect(input(el).value).toBe('ch');
      expect(optionLabels(el)).toEqual(['Cherry']);
      input(el).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await el.updateComplete;
      expect(input(el).value).toBe('Banana');
    });

    it('shows the label of a value set while the list is open without a search', async () => {
      const el = await mountApple();
      input(el).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      await el.updateComplete;
      el.value = 'banana';
      await el.updateComplete;
      await el.updateComplete;
      expect(input(el).value).toBe('Banana');
    });
  });

  describe('visible label (GHD-114)', () => {
    const labelOf = (el: GhCombobox): HTMLLabelElement | null =>
      el.shadowRoot?.querySelector('label') ?? null;
    const listboxName = (el: GhCombobox): string | null | undefined =>
      el.shadowRoot?.querySelector('[role="listbox"]')?.getAttribute('aria-label');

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

  // Disabled uses the disabled tokens, as on React, React Native, gh-input and gh-select.
  describe('disabled (GHD-110)', () => {
    const css = cssTextOf(GhCombobox.styles);

    it('does not fade the host with opacity', () => {
      expect(ruleBodies(css, ':host(:disabled)').join('')).not.toMatch(/opacity/);
    });

    it('outlines the field with --comp-combobox-stroke-disabled', () => {
      expect(declares(css, ':host(:disabled)', 'color', '--comp-combobox-stroke-disabled')).toBe(
        true,
      );
    });

    it('fills the field with --comp-combobox-bg-disabled', () => {
      expect(
        declares(css, ':host(:disabled) .sketch-fill', 'fill', '--comp-combobox-bg-disabled'),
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

    it('closes the listbox when its fieldset disables it while open', async () => {
      const el = await mountCombobox();
      const field = input(el);
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      await el.updateComplete;
      el.formDisabledCallback(true);
      await el.updateComplete;
      expect(field.getAttribute('aria-expanded')).toBe('false');
      expect(el.shadowRoot?.querySelector('gh-select-listbox')?.hasAttribute('open')).toBe(false);
    });

    it('restores the selected label and drops the typed filter when disabled mid-search', async () => {
      const el = await mountCombobox();
      el.value = 'apple';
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
      // The abandoned `Ban` filter is gone, so every option shows (GHD-116).
      expect(optionLabels(el)).toEqual(['Apple', 'Banana', 'Cherry']);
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
        ?.querySelector('[role="listbox"]')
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
