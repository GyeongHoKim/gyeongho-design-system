import { rectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhButton } from '../components/button.js';
import { GhInput } from '../components/input.js';
import '../components/form-field.js';
import { cssTextOf, declares, paintsWithFullOpacity, ruleBodies } from './css-rules.js';
import { cleanup, mount, setSize, strokePaths } from './fixture.js';

function typeInto(el: GhInput, value: string): void {
  const input = el.shadowRoot?.querySelector('input');
  if (!input) {
    throw new Error('input not rendered');
  }
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
}

describe('gh-input', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-input')).toBe(GhInput);
  });

  it('renders a native input', async () => {
    const el = await mount(new GhInput());
    expect(el.shadowRoot?.querySelector('input')).not.toBeNull();
  });

  it('associates a visible label with the input', async () => {
    const el = await mount(new GhInput());
    el.label = 'Email';
    await el.updateComplete;
    const label = el.shadowRoot?.querySelector('label');
    const input = el.shadowRoot?.querySelector('input');
    expect(label?.getAttribute('for')).toBe(input?.id);
  });

  it('falls back to an aria-label from the placeholder', async () => {
    const el = await mount(new GhInput());
    el.placeholder = 'Search';
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('input')?.getAttribute('aria-label')).toBe('Search');
  });

  it('updates value and emits input on typing', async () => {
    const el = await mount(new GhInput());
    const onInput = vi.fn();
    el.addEventListener('input', onInput);
    typeInto(el, 'hello');
    expect(el.value).toBe('hello');
    expect(onInput).toHaveBeenCalled();
  });

  it('is form-associated (resolves its owning form)', async () => {
    const form = document.createElement('form');
    const el = new GhInput();
    el.name = 'email';
    form.append(el);
    document.body.append(form);
    await el.updateComplete;
    typeInto(el, 'a@b.com');
    expect(el.form).toBe(form);
    expect(el.value).toBe('a@b.com');
  });

  describe('implicit submission (Enter)', () => {
    async function mountInForm(): Promise<{ el: GhInput; form: HTMLFormElement }> {
      const form = document.createElement('form');
      const el = new GhInput();
      form.append(el);
      document.body.append(form);
      await el.updateComplete;
      return { el, form };
    }

    function pressKey(el: GhInput, init: KeyboardEventInit): KeyboardEvent {
      const input = el.shadowRoot?.querySelector('input');
      if (!input) {
        throw new Error('input not rendered');
      }
      const event = new KeyboardEvent('keydown', {
        bubbles: true,
        composed: true,
        cancelable: true,
        ...init,
      });
      input.dispatchEvent(event);
      return event;
    }

    /** Records each submit's submitter and stops the (unimplemented) navigation. */
    function captureSubmits(form: HTMLFormElement): (HTMLElement | null)[] {
      const submitters: (HTMLElement | null)[] = [];
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        submitters.push((event as SubmitEvent).submitter);
      });
      return submitters;
    }

    /** Implicit submission runs after dispatch, like the native default action. */
    const afterDispatch = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

    afterEach(() => {
      for (const form of document.querySelectorAll('form')) {
        form.remove();
      }
    });

    it('requests submit on the owning form when Enter is pressed', async () => {
      const { el, form } = await mountInForm();
      const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(requestSubmit).toHaveBeenCalledTimes(1);
    });

    it('clicks the default button, so the form submits with it as the submitter', async () => {
      const { el, form } = await mountInForm();
      const first = document.createElement('button');
      first.type = 'submit';
      first.name = 'intent';
      first.value = 'search';
      const second = document.createElement('button');
      second.type = 'submit';
      form.append(first, second);
      const onClick = vi.fn();
      first.addEventListener('click', onClick);
      const submitters = captureSubmits(form);
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(submitters).toEqual([first]);
    });

    it('does not submit when a click listener on the default button cancels it', async () => {
      const { el, form } = await mountInForm();
      const button = document.createElement('button');
      button.type = 'submit';
      button.addEventListener('click', (event) => event.preventDefault());
      form.append(button);
      const submitters = captureSubmits(form);
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(submitters).toEqual([]);
    });

    it('treats an image input as the default button', async () => {
      const { el, form } = await mountInForm();
      const image = document.createElement('input');
      image.type = 'image';
      const button = document.createElement('button');
      button.type = 'submit';
      form.append(image, button);
      const onImageClick = vi.fn();
      const onButtonClick = vi.fn();
      image.addEventListener('click', onImageClick);
      button.addEventListener('click', onButtonClick);
      captureSubmits(form);
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(onImageClick).toHaveBeenCalledTimes(1);
      expect(onButtonClick).not.toHaveBeenCalled();
    });

    it('does not submit when the default button is disabled', async () => {
      const { el, form } = await mountInForm();
      const button = document.createElement('button');
      button.type = 'submit';
      button.disabled = true;
      form.append(button);
      const requestSubmit = vi.spyOn(form, 'requestSubmit');
      const submitters = captureSubmits(form);
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(requestSubmit).not.toHaveBeenCalled();
      expect(submitters).toEqual([]);
    });

    it('does not submit when the default button is in a disabled fieldset', async () => {
      const { el, form } = await mountInForm();
      const fieldset = document.createElement('fieldset');
      fieldset.disabled = true;
      const button = document.createElement('button');
      button.type = 'submit';
      fieldset.append(button);
      form.append(fieldset);
      const requestSubmit = vi.spyOn(form, 'requestSubmit');
      const submitters = captureSubmits(form);
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(requestSubmit).not.toHaveBeenCalled();
      expect(submitters).toEqual([]);
    });

    it('submits without a submitter when a gh-button comes before a native button', async () => {
      const { el, form } = await mountInForm();
      const ghButton = new GhButton();
      ghButton.type = 'submit';
      const native = document.createElement('button');
      native.type = 'submit';
      form.append(ghButton, native);
      await ghButton.updateComplete;
      const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(requestSubmit).toHaveBeenCalledTimes(1);
      expect(requestSubmit.mock.calls[0]?.[0]).toBeUndefined();
    });

    it('fires click on a default gh-button and submits unless it is cancelled', async () => {
      const { el, form } = await mountInForm();
      const ghButton = new GhButton();
      ghButton.type = 'submit';
      form.append(ghButton);
      await ghButton.updateComplete;
      const onClick = vi.fn();
      ghButton.addEventListener('click', onClick);
      const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(requestSubmit).toHaveBeenCalledTimes(1);

      requestSubmit.mockClear();
      ghButton.addEventListener('click', (event) => event.preventDefault());
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(requestSubmit).not.toHaveBeenCalled();
    });

    it('skips a gh-button in link mode, which renders an anchor and does not submit', async () => {
      const { el, form } = await mountInForm();
      const link = new GhButton();
      link.type = 'submit';
      link.href = '/elsewhere';
      const native = document.createElement('button');
      native.type = 'submit';
      form.append(link, native);
      await link.updateComplete;
      const submitters = captureSubmits(form);
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(submitters).toEqual([native]);
    });

    it('skips a gh-button wrapping a light-DOM <a href> (GHD-71)', async () => {
      const { el, form } = await mountInForm();
      const link = new GhButton();
      link.type = 'submit';
      link.innerHTML = '<a href="/elsewhere">Elsewhere</a>';
      const native = document.createElement('button');
      native.type = 'submit';
      form.append(link, native);
      await link.updateComplete;
      const submitters = captureSubmits(form);
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(submitters).toEqual([native]);
    });

    it('does not submit when the default gh-button is disabled', async () => {
      const { el, form } = await mountInForm();
      const ghButton = new GhButton();
      ghButton.type = 'submit';
      ghButton.disabled = true;
      form.append(ghButton);
      await ghButton.updateComplete;
      const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(requestSubmit).not.toHaveBeenCalled();
    });

    it.each([{ isComposing: true }, { keyCode: 229 }])(
      'does not submit with the Enter of an IME composition, with %o',
      async (composing) => {
        const { el, form } = await mountInForm();
        const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
        pressKey(el, { key: 'Enter', ...composing });
        await afterDispatch();
        expect(requestSubmit).not.toHaveBeenCalled();
      },
    );

    it('does not submit for other keys', async () => {
      const { el, form } = await mountInForm();
      const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
      pressKey(el, { key: 'a' });
      await afterDispatch();
      expect(requestSubmit).not.toHaveBeenCalled();
    });

    it('does not submit when a listener already handled Enter', async () => {
      const { el, form } = await mountInForm();
      const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
      el.addEventListener('keydown', (event) => event.preventDefault());
      pressKey(el, { key: 'Enter' });
      await afterDispatch();
      expect(requestSubmit).not.toHaveBeenCalled();
    });

    it('does nothing outside a form', async () => {
      const el = await mount(new GhInput());
      pressKey(el, { key: 'Enter' });
      await expect(afterDispatch()).resolves.toBeUndefined();
    });
  });

  describe('type validity', () => {
    it('is invalid when an email field holds a malformed address', async () => {
      const el = await mount(new GhInput());
      el.type = 'email';
      await el.updateComplete;
      typeInto(el, 'abc');
      await el.updateComplete;
      expect(el.validity.valid).toBe(false);
    });

    it('is valid for a well-formed address and for an empty optional field', async () => {
      const el = await mount(new GhInput());
      el.type = 'email';
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
      typeInto(el, 'a@b.com');
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
    });

    it('re-checks validity on input even when the value does not change', async () => {
      const el = await mount(new GhInput());
      el.type = 'number';
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
      const input = el.shadowRoot?.querySelector('input');
      if (!input) {
        throw new Error('input not rendered');
      }
      // A partial number such as "-" reads as "" but flags badInput; jsdom
      // cannot produce that state, so stub it.
      Object.defineProperty(input, 'validity', {
        configurable: true,
        get: () => ({ badInput: true, valid: false }),
      });
      typeInto(el, '');
      await el.updateComplete;
      expect(el.validity.valid).toBe(false);
    });

    it('re-checks the value when the type changes', async () => {
      const el = await mount(new GhInput());
      typeInto(el, 'abc');
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
      el.type = 'email';
      await el.updateComplete;
      expect(el.validity.valid).toBe(false);
    });
  });

  it('reports a valueMissing validity error when required and empty', async () => {
    const el = await mount(new GhInput());
    el.required = true;
    await el.updateComplete;
    expect(el.validity.valueMissing).toBe(true);
    typeInto(el, 'x');
    await el.updateComplete;
    expect(el.validity.valueMissing).toBe(false);
  });

  it('checks validity again once its fieldset is enabled', async () => {
    const el = await mount(new GhInput());
    el.required = true;
    el.formDisabledCallback(true);
    await el.updateComplete;
    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(el.validity.valueMissing).toBe(true);
  });

  it('clears its value via the form reset callback', async () => {
    const el = await mount(new GhInput());
    typeInto(el, 'text');
    expect(el.value).toBe('text');
    el.formResetCallback();
    await el.updateComplete;
    expect(el.value).toBe('');
  });

  it('draws a sketchy outline once sized', async () => {
    const el = await mount(new GhInput());
    await setSize(el, 220, 44);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length).toBeGreaterThan(0);
  });
  // gh-form-field names its slotted control with aria-label/aria-description on
  // the host; the inner input is the control, so it takes them (GHD-106).
  it('forwards host aria-label and aria-description to the inner input', async () => {
    const el = new GhInput();
    el.placeholder = 'you@example.com';
    el.setAttribute('aria-label', 'Email');
    el.setAttribute('aria-description', 'Work address');
    await mount(el);
    const control = el.shadowRoot?.querySelector('input');
    expect(control?.getAttribute('aria-label')).toBe('Email');
    expect(control?.getAttribute('aria-description')).toBe('Work address');
    el.setAttribute('aria-label', 'Work email');
    el.removeAttribute('aria-description');
    await el.updateComplete;
    expect(control?.getAttribute('aria-label')).toBe('Work email');
    expect(control?.hasAttribute('aria-description')).toBe(false);
    el.removeAttribute('aria-label');
    await el.updateComplete;
    expect(control?.getAttribute('aria-label')).toBe('you@example.com');
  });

  it('names the inner input through a wrapping gh-form-field', async () => {
    const field = document.createElement('gh-form-field');
    field.setAttribute('label', 'Email');
    field.setAttribute('helper-text', 'Work address');
    field.appendChild(new GhInput());
    await mount(field);
    const el = field.querySelector('gh-input') as GhInput;
    await el.updateComplete;
    const control = el.shadowRoot?.querySelector('input');
    expect(control?.getAttribute('aria-label')).toBe('Email');
    expect(control?.getAttribute('aria-description')).toBe('Work address');
  });

  describe('comp.input tokens', () => {
    const css = cssTextOf(GhInput.styles);

    it('outlines the field with --comp-input-stroke-default', () => {
      expect(declares(css, ':host', 'color', '--comp-input-stroke-default')).toBe(true);
    });

    it('outlines the focused field with --comp-input-stroke-focus', () => {
      expect(declares(css, ':host(:focus-within)', 'color', '--comp-input-stroke-focus')).toBe(
        true,
      );
    });

    it('pads the text with the vertical and horizontal padding tokens', () => {
      expect(ruleBodies(css, 'input').join('\n')).toMatch(
        /padding:\s*var\(--comp-input-padding-vertical\)\s+var\(--comp-input-padding-horizontal\)/,
      );
    });

    it('paints the value with --comp-input-text-value', () => {
      expect(declares(css, 'input', 'color', '--comp-input-text-value')).toBe(true);
    });

    it('spaces the label and the field with --comp-input-gap', () => {
      expect(declares(css, '.field', 'gap', '--comp-input-gap')).toBe(true);
    });

    it('draws the outline with comp.input.sketch', async () => {
      const el = await mount(new GhInput());
      el.seed = 7;
      await setSize(el, 220, 44);
      const expected = rectangle(0, 0, 220, 44, { ...tokens.comp.input.sketch, seed: 7 });
      expect(strokePaths(el)).toEqual(expected.strokePaths);
    });
  });

  describe('placeholder colour (GHD-108)', () => {
    const css = cssTextOf(GhInput.styles);

    it('paints `input::placeholder` with --comp-input-text-placeholder', () => {
      expect(
        paintsWithFullOpacity(css, 'input::placeholder', '--comp-input-text-placeholder'),
      ).toBe(true);
    });

    it('paints `input:disabled::placeholder` with --comp-input-text-disabled', () => {
      expect(
        paintsWithFullOpacity(css, 'input:disabled::placeholder', '--comp-input-text-disabled'),
      ).toBe(true);
    });

    it('does not paint the enabled placeholder with the disabled text colour', () => {
      expect(css).not.toMatch(/(^|[}\s])input::placeholder\s*\{[^}]*--sys-color-text-disabled/);
    });
  });
});
