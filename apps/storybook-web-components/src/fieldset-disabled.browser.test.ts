/**
 * A `<fieldset disabled>` around a form control disables it through
 * `formDisabledCallback`, and enabling the fieldset must hand the control back.
 * jsdom never calls that callback, so this runs in Chromium.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/checkbox';
import '@ghds/web-components/combobox';
import '@ghds/web-components/date-picker';
import '@ghds/web-components/input';
import '@ghds/web-components/radio';
import '@ghds/web-components/select';
import '@ghds/web-components/slider';
import '@ghds/web-components/switch';
import '@ghds/web-components/textarea';
import '@ghds/web-components/toggle';
import { userEvent } from '@vitest/browser/context';
import { afterEach, describe, expect, it, vi } from 'vitest';

type Control = HTMLElement & { updateComplete: Promise<boolean> } & Record<string, unknown>;

/** The element in the control's shadow root that takes the user's input. */
function part(control: Control, selector: string): HTMLElement {
  const element = control.shadowRoot?.querySelector<HTMLElement>(selector);
  if (!element) {
    throw new Error(`${selector} not rendered in ${control.localName}`);
  }
  return element;
}

const OPTIONS = [{ value: 'a', label: 'Apple' }];

const cases: {
  tag: string;
  attributes?: string;
  setup?: (control: Control) => void;
  /** Uses the control, then returns whether it responded. */
  use: (control: Control) => Promise<boolean>;
}[] = [
  {
    tag: 'gh-checkbox',
    use: async (el) => {
      await userEvent.click(part(el, 'input'));
      return el.checked === true;
    },
  },
  {
    tag: 'gh-radio',
    attributes: 'value="1"',
    use: async (el) => {
      await userEvent.click(part(el, 'input'));
      return el.checked === true;
    },
  },
  {
    tag: 'gh-switch',
    use: async (el) => {
      await userEvent.click(part(el, 'input'));
      return el.checked === true;
    },
  },
  {
    tag: 'gh-toggle',
    use: async (el) => {
      await userEvent.click(part(el, 'button'));
      return el.pressed === true;
    },
  },
  {
    tag: 'gh-input',
    use: async (el) => {
      await userEvent.type(part(el, 'input'), 'hi');
      return el.value === 'hi';
    },
  },
  {
    tag: 'gh-textarea',
    use: async (el) => {
      await userEvent.type(part(el, 'textarea'), 'hi');
      return el.value === 'hi';
    },
  },
  {
    tag: 'gh-slider',
    attributes: 'value="50"',
    use: async (el) => {
      part(el, 'input').focus();
      await userEvent.keyboard('{ArrowRight}');
      return Number(el.value) > 50;
    },
  },
  {
    tag: 'gh-select',
    setup: (el) => {
      el.options = OPTIONS;
    },
    use: async (el) => {
      const trigger = part(el, '[role="combobox"]');
      await userEvent.click(trigger);
      return trigger.getAttribute('aria-expanded') === 'true';
    },
  },
  {
    tag: 'gh-combobox',
    setup: (el) => {
      el.options = OPTIONS;
    },
    use: async (el) => {
      const input = part(el, 'input');
      await userEvent.click(input);
      return input.getAttribute('aria-expanded') === 'true';
    },
  },
  {
    tag: 'gh-date-picker',
    use: async (el) => {
      const trigger = part(el, '.trigger');
      await userEvent.click(trigger);
      return trigger.getAttribute('aria-expanded') === 'true';
    },
  },
];

describe.each(cases)(
  '$tag in a disabled fieldset in Chromium',
  ({ tag, attributes, setup, use }) => {
    afterEach(() => {
      document.body.replaceChildren();
    });

    const markup = `<${tag} label="Field" name="field" ${attributes ?? ''}></${tag}>`;

    async function render(): Promise<{ fieldset: HTMLFieldSetElement; el: Control }> {
      document.body.innerHTML = `<form><fieldset disabled>${markup}</fieldset></form>`;
      const fieldset = document.querySelector('fieldset') as HTMLFieldSetElement;
      const el = document.querySelector(tag) as Control;
      setup?.(el);
      await el.updateComplete;
      return { fieldset, el };
    }

    it('is disabled while the fieldset is', async () => {
      const { el } = await render();
      expect(el.matches(':disabled')).toBe(true);
      expect(el.shadowRoot?.querySelector(':enabled')).toBeNull();
    });

    it('looks like a control with its own disabled', async () => {
      const { el } = await render();
      document.body.insertAdjacentHTML('beforeend', markup);
      const own = document.body.lastElementChild as Control;
      own.toggleAttribute('disabled', true);
      setup?.(own);
      await own.updateComplete;
      // A pointer an earlier test left over the control would paint its hover look.
      const away = document.createElement('p');
      away.textContent = 'Away';
      document.body.append(away);
      await userEvent.hover(away);
      // Every part's paint, so a disabled rule on an inner part counts too. Sketches
      // draw once sized, so wait for both controls to settle.
      const look = (control: Control) => {
        const parts = [control, ...(control.shadowRoot?.querySelectorAll('*') ?? [])];
        const paints = parts.map((part) => {
          const style = getComputedStyle(part);
          return [part.localName, style.color, style.opacity, style.fill, style.stroke].join(' ');
        });
        return [...new Set(paints)].sort();
      };
      await vi.waitFor(() => expect(look(el)).toEqual(look(own)));
    });

    it('can be used again once the fieldset is enabled', async () => {
      const { fieldset, el } = await render();
      fieldset.disabled = false;
      await el.updateComplete;
      expect(el.matches(':disabled')).toBe(false);
      expect(await use(el)).toBe(true);
    });

    it('keeps its own disabled after the fieldset is enabled', async () => {
      const { fieldset, el } = await render();
      el.toggleAttribute('disabled', true);
      fieldset.disabled = false;
      await el.updateComplete;
      expect(el.matches(':disabled')).toBe(true);
      expect(el.shadowRoot?.querySelector(':enabled')).toBeNull();
    });
  },
);
