import { afterEach, describe, expect, it } from 'vitest';
import { GhCheckbox } from '../components/checkbox.js';
import {
  computedSketchFill,
  contrast,
  resolve,
  type Theme,
  themeVars,
  tokenColor,
} from './computed-fill.js';
import { cleanup, mount, setSize } from './fixture.js';

function toggle(el: GhCheckbox): void {
  const input = el.shadowRoot?.querySelector('input');
  if (!input) {
    throw new Error('input not rendered');
  }
  input.checked = !input.checked;
  input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
}

describe('gh-checkbox', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-checkbox')).toBe(GhCheckbox);
  });

  it('renders a native checkbox input', async () => {
    const el = await mount(new GhCheckbox());
    const input = el.shadowRoot?.querySelector('input');
    expect(input?.type).toBe('checkbox');
  });

  it('associates a visible label with the input', async () => {
    const el = await mount(new GhCheckbox());
    el.label = 'Subscribe';
    await el.updateComplete;
    const label = el.shadowRoot?.querySelector('label');
    const input = el.shadowRoot?.querySelector('input');
    expect(label?.getAttribute('for')).toBe(input?.id);
  });

  it('toggles checked and emits change', async () => {
    const el = await mount(new GhCheckbox());
    expect(el.checked).toBe(false);
    toggle(el);
    expect(el.checked).toBe(true);
  });

  it('reflects checked as a host attribute and exposes it as a form value', async () => {
    const el = await mount(new GhCheckbox());
    el.value = 'yes';
    toggle(el);
    await el.updateComplete;
    expect(el.hasAttribute('checked')).toBe(true);
  });

  it('sets the indeterminate DOM property on the native input', async () => {
    const el = await mount(new GhCheckbox());
    el.indeterminate = true;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('input')?.indeterminate).toBe(true);

    el.indeterminate = false;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('input')?.indeterminate).toBe(false);
  });

  it('is form-associated (resolves its owning form)', async () => {
    const form = document.createElement('form');
    const el = new GhCheckbox();
    el.name = 'subscribe';
    form.append(el);
    document.body.append(form);
    await el.updateComplete;
    expect(el.form).toBe(form);
  });

  it('clears checked via the form reset callback', async () => {
    const el = await mount(new GhCheckbox());
    toggle(el);
    expect(el.checked).toBe(true);
    el.formResetCallback();
    await el.updateComplete;
    expect(el.checked).toBe(false);
  });

  it('mirrors the form-disabled callback to the disabled property', async () => {
    const el = await mount(new GhCheckbox());
    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(el.disabled).toBe(true);
  });

  it('draws a sketchy box once sized', async () => {
    const el = await mount(new GhCheckbox());
    await setSize(el, 24, 24);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length).toBeGreaterThan(0);
  });

  it('renders the check icon only when checked', async () => {
    const el = await mount(new GhCheckbox());
    await setSize(el, 24, 24);
    expect(el.shadowRoot?.querySelector('gh-icon')).toBeNull();
    toggle(el);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('gh-icon')).not.toBeNull();
  });

  // GHD-97: an indeterminate box drew its white mark on the white unchecked
  // fill (1:1). The mixed state uses the checked palette, like native controls.
  describe('indeterminate palette (GHD-97)', () => {
    /** Every `selector { prop: value }` rule in the component styles, in order. */
    const rules = (): { selectors: string[]; body: string }[] => {
      const css = ([GhCheckbox.styles] as unknown[])
        .flat(Infinity)
        .map((r) => (r as { cssText: string }).cssText)
        .join('\n');
      return [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({
        selectors: (m[1] as string).split(',').map((sel) => sel.trim()),
        body: m[2] as string,
      }));
    };

    /** The last value `prop` is given for exactly `selector`. */
    const valueFor = (selector: string, prop: string): string | undefined => {
      let value: string | undefined;
      for (const rule of rules()) {
        if (!rule.selectors.includes(selector)) {
          continue;
        }
        const match = new RegExp(`(?:^|;|\\s)${prop}:\\s*([^;]+)`).exec(rule.body);
        if (match) {
          value = (match[1] as string).trim();
        }
      }
      return value;
    };

    it('fills an indeterminate box with the checked fill and outline', () => {
      expect(valueFor(':host([indeterminate])', '--ghds-sketch-fill-color')).toBe(
        'var(--comp-checkbox-bg-checked-default)',
      );
      expect(valueFor(':host([indeterminate])', 'color')).toBe(
        'var(--comp-checkbox-stroke-checked)',
      );
      expect(valueFor(':host([indeterminate]:hover)', '--ghds-sketch-fill-color')).toBe(
        'var(--comp-checkbox-bg-checked-hover)',
      );
    });

    it('uses the checked disabled fill when disabled and indeterminate', () => {
      expect(valueFor(':host([disabled][indeterminate])', '--ghds-sketch-fill-color')).toBe(
        'var(--comp-checkbox-bg-checked-disabled)',
      );
    });

    it('keeps the unchecked fill only for a box that is neither checked nor indeterminate', () => {
      expect(valueFor(':host(:not([checked]))', '--ghds-sketch-fill-color')).toBeUndefined();
      expect(
        valueFor(':host(:not([checked]):not([indeterminate]))', '--ghds-sketch-fill-color'),
      ).toBe('var(--comp-checkbox-bg-unchecked-default)');
      expect(
        valueFor(
          ':host([disabled]:not([checked]):not([indeterminate]))',
          '--ghds-sketch-fill-color',
        ),
      ).toBe('var(--comp-checkbox-bg-unchecked-disabled)');
    });

    it('reflects indeterminate as a host attribute without changing the form value', async () => {
      const el = await mount(new GhCheckbox());
      el.indeterminate = true;
      await el.updateComplete;
      expect(el.hasAttribute('indeterminate')).toBe(true);
      expect(el.checked).toBe(false);
      expect(el.shadowRoot?.querySelector('gh-icon')?.getAttribute('name')).toBe('minus');
      toggle(el);
      await el.updateComplete;
      expect(el.checked).toBe(true);
      expect(el.hasAttribute('indeterminate')).toBe(false);
    });
  });
  // GHD-97: `solid()` hands back one closed ring per contour, which the base
  // `.sketch-fill` rule only strokes with a thin line, so the interior stayed
  // transparent and the white mark sat on the page (1:1 on white). See
  // ./computed-fill.ts for how the browser cascade is resolved under jsdom.
  describe('computed box fill (GHD-97)', () => {
    const computedFill = (host: GhCheckbox, theme: Theme): string =>
      computedSketchFill(host, GhCheckbox.styles, theme);
    const markColor = (theme: Theme): string => tokenColor('--comp-checkbox-mark', theme);

    for (const theme of ['light', 'dark'] as const) {
      for (const state of ['indeterminate', 'checked'] as const) {
        it(`paints a ${state} box with the checked fill, mark >= 3:1 (${theme})`, async () => {
          const el = await mount(new GhCheckbox());
          el.seed = 1;
          el[state] = true;
          await setSize(el, 24, 24);
          await el.updateComplete;
          expect(el.shadowRoot?.querySelectorAll('path.sketch-fill').length ?? 0).toBeGreaterThan(
            0,
          );

          const fill = computedFill(el, theme);
          expect(fill).toBe(resolve('var(--comp-checkbox-bg-checked-default)', themeVars(theme)));
          expect(contrast(markColor(theme), fill)).toBeGreaterThanOrEqual(3);
        });
      }

      it(`paints an unchecked box with the unchecked fill, like React (${theme})`, async () => {
        const el = await mount(new GhCheckbox());
        el.seed = 1;
        await setSize(el, 24, 24);
        await el.updateComplete;
        expect(computedFill(el, theme)).toBe(
          resolve('var(--comp-checkbox-bg-unchecked-default)', themeVars(theme)),
        );
      });
    }
  });
});
