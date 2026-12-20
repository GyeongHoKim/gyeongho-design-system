import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhSelect } from '../components/select.js';
import '../components/select-listbox.js';
import '../components/form-field.js';
import { toPx } from '../units.js';
import { cssTextOf, declares } from './css-rules.js';
import { cleanup, mount, pointerDown, press, setSize, settle } from './fixture.js';

const FRUIT_OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
  { value: 'date', label: 'Date' },
];

async function mountSelect(): Promise<GhSelect> {
  const el = new GhSelect();
  el.label = 'Fruit';
  el.placeholder = 'Choose a fruit';
  el.options = FRUIT_OPTIONS;
  return mount(el);
}

function trigger(el: GhSelect): HTMLButtonElement {
  const button = el.shadowRoot?.querySelector('button');
  if (!button) {
    throw new Error('trigger not rendered');
  }
  return button;
}

/** The id of the option the trigger points to, when it exists in the trigger's own shadow root. */
function activeDescendantId(el: GhSelect): string | null {
  const id = trigger(el).getAttribute('aria-activedescendant');
  return (id && el.shadowRoot?.getElementById(id)?.id) ?? null;
}

describe('gh-select', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-select')).toBe(GhSelect);
  });

  it('renders a native button trigger', async () => {
    const el = await mountSelect();
    expect(trigger(el).tagName).toBe('BUTTON');
  });

  it('shows the placeholder when nothing is selected', async () => {
    const el = await mountSelect();
    expect(trigger(el).textContent).toContain('Choose a fruit');
  });

  it('associates a visible label with the trigger', async () => {
    const el = await mountSelect();
    const label = el.shadowRoot?.querySelector('label');
    expect(label?.textContent).toBe('Fruit');
    expect(trigger(el).getAttribute('aria-labelledby')).toBe(label?.id);
  });

  it('opens the listbox on click and closes on option click, dispatching change', async () => {
    const el = await mountSelect();
    const onChange = vi.fn();
    el.addEventListener('change', onChange);

    trigger(el).click();
    await el.updateComplete;
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');

    const bananaOption = el.shadowRoot?.querySelector('[id$="-option-banana"]') as HTMLElement;
    bananaOption.click();
    await el.updateComplete;

    expect(el.value).toBe('banana');
    expect(onChange).toHaveBeenCalled();
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
    expect(trigger(el).textContent).toContain('Banana');
  });

  it('ignores clicks on a disabled option', async () => {
    const el = await mountSelect();
    trigger(el).click();
    await el.updateComplete;
    const cherryOption = el.shadowRoot?.querySelector('[id$="-option-cherry"]') as HTMLElement;
    cherryOption.click();
    await el.updateComplete;
    expect(el.value).toBe('');
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
  });

  it('is form-associated and reflects the selected value as a form attribute', async () => {
    const form = document.createElement('form');
    const el = new GhSelect();
    el.name = 'fruit';
    el.options = FRUIT_OPTIONS;
    form.append(el);
    document.body.append(form);
    await el.updateComplete;
    expect(el.form).toBe(form);

    el.value = 'apple';
    await el.updateComplete;
    expect(el.getAttribute('value')).toBe('apple');
  });

  it('restores its authored default value via the form reset callback', async () => {
    const el = new GhSelect();
    el.value = 'apple';
    el.options = FRUIT_OPTIONS;
    await mount(el);
    el.value = 'banana';
    await el.updateComplete;
    el.formResetCallback();
    await el.updateComplete;
    expect(el.value).toBe('apple');
  });

  it('opens and highlights the first option on ArrowDown, then moves the highlight', async () => {
    const el = await mountSelect();
    const t = trigger(el);
    press(t, 'ArrowDown');
    await el.updateComplete;
    expect(activeDescendantId(el)).toContain('option-apple');

    press(t, 'ArrowDown');
    await el.updateComplete;
    expect(activeDescendantId(el)).toContain('option-banana');
  });

  it('points to no option before one is highlighted, even with an empty-value option (GHD-127)', async () => {
    const el = await mountSelect();
    el.options = [{ value: '', label: 'Choose', disabled: true }, ...FRUIT_OPTIONS];
    trigger(el).click();
    await el.updateComplete;
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
    expect(activeDescendantId(el)).toBeNull();
  });

  it('skips disabled options when moving the highlight', async () => {
    const el = await mountSelect();
    const t = trigger(el);
    press(t, 'ArrowDown');
    press(t, 'ArrowDown');
    press(t, 'ArrowDown');
    await el.updateComplete;
    expect(activeDescendantId(el)).toContain('option-date');
  });

  it('jumps to the first/last enabled option on Home/End', async () => {
    const el = await mountSelect();
    const t = trigger(el);
    press(t, 'ArrowDown');
    press(t, 'End');
    await el.updateComplete;
    expect(activeDescendantId(el)).toContain('option-date');

    press(t, 'Home');
    await el.updateComplete;
    expect(activeDescendantId(el)).toContain('option-apple');
  });

  it('selects the highlighted option on Enter and closes the panel', async () => {
    const el = await mountSelect();
    const t = trigger(el);
    press(t, 'ArrowDown');
    press(t, 'ArrowDown');
    press(t, 'Enter');
    await el.updateComplete;
    expect(el.value).toBe('banana');
    expect(t.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on Escape without selecting', async () => {
    const el = await mountSelect();
    const t = trigger(el);
    press(t, 'ArrowDown');
    press(t, 'Escape');
    await el.updateComplete;
    expect(el.value).toBe('');
    expect(t.getAttribute('aria-expanded')).toBe('false');
  });

  it('jumps to a matching option via typeahead', async () => {
    const el = await mountSelect();
    const t = trigger(el);
    press(t, 'ArrowDown');
    press(t, 'd');
    press(t, 'a');
    await el.updateComplete;
    expect(activeDescendantId(el)).toContain('option-date');
  });

  it('starts the typeahead search over after a pause', async () => {
    vi.useFakeTimers();
    try {
      const el = await mountSelect();
      const t = trigger(el);
      press(t, 'ArrowDown');
      press(t, 'd');
      vi.advanceTimersByTime(500);
      press(t, 'a');
      await el.updateComplete;
      expect(activeDescendantId(el)).toContain('option-apple');
    } finally {
      vi.useRealTimers();
    }
  });

  it('closes when clicking outside the trigger and panel', async () => {
    const el = await mountSelect();
    const outside = document.createElement('button');
    document.body.append(outside);
    trigger(el).click();
    await el.updateComplete;
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');

    outside.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
  });

  it('stays open on a pointerdown on one of its options', async () => {
    const el = await mountSelect();
    trigger(el).click();
    await el.updateComplete;
    pointerDown(el.shadowRoot?.querySelector('[role="option"]') as HTMLElement);
    await el.updateComplete;
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
  });

  it('hangs the list below the trigger by the panel offset, at least as wide as the trigger', async () => {
    const el = await mountSelect();
    // jsdom's viewport has no height, so a taller trigger would flip the list above it.
    await setSize(el, 160, 0);
    trigger(el).click();
    await settle(el);
    const list = el.shadowRoot?.querySelector('gh-select-listbox') as HTMLElement;
    expect(list.style.top).toBe(`${toPx(tokens.comp.select.panel.offset)}px`);
    expect(list.style.minWidth).toBe('160px');
  });

  it('stops watching the list once closed, also after it closed and opened before a render', async () => {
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
      const el = await mountSelect();
      // The sketched borders always watch their size.
      const closed = watching.size;
      trigger(el).click();
      await el.updateComplete;
      expect(watching.size).toBeGreaterThan(closed);
      // The next render sees an open list, as if nothing had happened.
      press(trigger(el), 'Escape');
      trigger(el).click();
      await el.updateComplete;
      press(trigger(el), 'Escape');
      await el.updateComplete;
      expect(watching.size).toBe(closed);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('does not open when disabled', async () => {
    const el = await mountSelect();
    el.disabled = true;
    await el.updateComplete;
    trigger(el).click();
    await el.updateComplete;
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
  });

  // gh-form-field names its slotted control with aria-label/aria-description on
  // the host and hides its own visible label, so the combobox trigger must take them (GHD-106).
  it('paints the placeholder with its token, and the disabled token when disabled (GHD-115)', () => {
    const css = cssTextOf(GhSelect.styles);
    expect(declares(css, '.placeholder', 'color', '--comp-select-trigger-text-placeholder')).toBe(
      true,
    );
    expect(
      declares(
        css,
        '.trigger:disabled .placeholder',
        'color',
        '--comp-select-trigger-text-disabled',
      ),
    ).toBe(true);
  });

  it('names the combobox trigger through a wrapping gh-form-field', async () => {
    const field = document.createElement('gh-form-field');
    field.setAttribute('label', 'Role');
    field.setAttribute('helper-text', 'Who can edit');
    field.appendChild(new GhSelect());
    await mount(field);
    const el = field.querySelector('gh-select') as GhSelect;
    await el.updateComplete;
    const control = el.shadowRoot?.querySelector('button[role="combobox"]');
    expect(control?.getAttribute('aria-label')).toBe('Role');
    expect(control?.getAttribute('aria-description')).toBe('Who can edit');
    const listbox = el.shadowRoot?.querySelector('[role="listbox"]');
    expect(listbox?.getAttribute('aria-label')).toBe('Role');
    field.setAttribute('label', 'Team role');
    field.removeAttribute('helper-text');
    await (field as HTMLElement & { updateComplete: Promise<boolean> }).updateComplete;
    await el.updateComplete;
    expect(control?.getAttribute('aria-label')).toBe('Team role');
    expect(control?.hasAttribute('aria-description')).toBe(false);
  });

  describe('disabling while open (GHD-145)', () => {
    const mountOpen = async () => {
      const el = await mountSelect();
      trigger(el).click();
      await el.updateComplete;
      expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
      return el;
    };

    it('closes the list and stays closed when re-enabled', async () => {
      const el = await mountOpen();
      el.disabled = true;
      await el.updateComplete;
      expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
      expect(el.shadowRoot?.querySelector('gh-select-listbox')?.hasAttribute('open')).toBe(false);
      el.disabled = false;
      await el.updateComplete;
      expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
    });

    it('closes the list when its fieldset disables it', async () => {
      const el = await mountOpen();
      el.formDisabledCallback(true);
      await el.updateComplete;
      expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
      expect(el.shadowRoot?.querySelector('gh-select-listbox')?.hasAttribute('open')).toBe(false);
    });

    it('ignores an option chosen before the list closes', async () => {
      const el = await mountOpen();
      const change = vi.fn();
      el.addEventListener('change', change);
      el.disabled = true;
      (el.shadowRoot?.querySelector('[id$="-option-banana"]') as HTMLElement).click();
      await el.updateComplete;
      expect(el.value).toBe('');
      expect(change).not.toHaveBeenCalled();
    });
  });
});
