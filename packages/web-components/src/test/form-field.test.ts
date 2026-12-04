import { afterEach, describe, expect, it } from 'vitest';
import { GhFormField } from '../components/form-field.js';
import '../components/checkbox.js';
import '../components/input-otp.js';
import '../components/radio.js';
import '../components/slider.js';
import '../components/switch.js';
import { cleanup, mount } from './fixture.js';

describe('gh-form-field', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-form-field')).toBe(GhFormField);
  });

  // An id reference (`<label for>`, `aria-describedby`) cannot cross from the
  // light-DOM control into this element's shadow root, so the name and the
  // description are set on the control as text (GHD-106).
  it('names the slotted control with the visible label', async () => {
    const el = new GhFormField();
    el.for = 'email';
    el.label = 'Email';
    el.innerHTML = '<input />';
    await mount(el);
    const label = el.shadowRoot?.querySelector('label');
    expect(label?.textContent).toBe('Email');
    expect(label?.getAttribute('aria-hidden')).toBe('true');
    expect(label?.hasAttribute('for')).toBe(false);
    expect(el.querySelector('input')?.getAttribute('aria-label')).toBe('Email');
  });

  it('follows label changes and removals', async () => {
    const el = new GhFormField();
    el.label = 'Email';
    el.innerHTML = '<input />';
    await mount(el);
    el.label = 'Work email';
    await el.updateComplete;
    expect(el.querySelector('input')?.getAttribute('aria-label')).toBe('Work email');
    el.label = '';
    await el.updateComplete;
    expect(el.querySelector('input')?.hasAttribute('aria-label')).toBe(false);
  });

  it('never replaces an aria-label the consumer set', async () => {
    const el = new GhFormField();
    el.label = 'Email';
    el.innerHTML = '<input aria-label="Your email address" />';
    await mount(el);
    expect(el.querySelector('input')?.getAttribute('aria-label')).toBe('Your email address');
    el.label = '';
    await el.updateComplete;
    expect(el.querySelector('input')?.getAttribute('aria-label')).toBe('Your email address');
  });

  it('focuses the slotted control when the label is clicked, as <label for> would', async () => {
    const el = new GhFormField();
    el.label = 'Email';
    el.innerHTML = '<input />';
    await mount(el);
    el.shadowRoot?.querySelector('label')?.click();
    expect(document.activeElement).toBe(el.querySelector('input'));
  });

  it('renders no label when unset', async () => {
    const el = await mount(new GhFormField());
    expect(el.shadowRoot?.querySelector('label')).toBeNull();
  });

  it('renders helper text', async () => {
    const el = new GhFormField();
    el.helperText = "We'll never share it";
    await mount(el);
    expect(el.shadowRoot?.querySelector('.helper')?.textContent).toBe("We'll never share it");
  });

  it('renders an announced error', async () => {
    const el = new GhFormField();
    el.error = 'Required';
    await mount(el);
    const error = el.shadowRoot?.querySelector('.error');
    expect(error?.textContent).toBe('Required');
    expect(error?.getAttribute('role')).toBe('alert');
  });

  it('renders helper text and an error simultaneously', async () => {
    const el = new GhFormField();
    el.helperText = "We'll never share it";
    el.error = 'Required';
    await mount(el);
    expect(el.shadowRoot?.querySelector('.helper')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('.error')).not.toBeNull();
  });

  it('derives helperId/errorId from `for`', async () => {
    const el = new GhFormField();
    el.for = 'email';
    await mount(el);
    expect(el.helperId).toBe('email-helper');
    expect(el.errorId).toBe('email-error');
  });

  it('falls back to an internally generated id when `for` is unset', async () => {
    const el = await mount(new GhFormField());
    expect(el.helperId).toMatch(/^gh-form-field-\d+-helper$/);
    expect(el.errorId).toMatch(/^gh-form-field-\d+-error$/);
  });

  it('renders a slot for the wrapped control', async () => {
    const el = new GhFormField();
    el.innerHTML = '<input />';
    await mount(el);
    expect(el.shadowRoot?.querySelector('slot')).not.toBeNull();
    expect(el.querySelector('input')).not.toBeNull();
  });

  it('auto-assigns `for` as the id of the slotted control when it has none', async () => {
    const el = new GhFormField();
    el.for = 'email';
    el.innerHTML = '<input />';
    await mount(el);
    expect(el.querySelector('input')?.id).toBe('email');
  });

  it('does not override a slotted control that already has its own id', async () => {
    const el = new GhFormField();
    el.for = 'email';
    el.innerHTML = '<input id="already-set" />';
    await mount(el);
    expect(el.querySelector('input')?.id).toBe('already-set');
  });

  it('wires aria-description/aria-invalid onto the slotted control', async () => {
    const el = new GhFormField();
    el.for = 'email';
    el.helperText = "We'll never share it";
    el.error = 'Required';
    el.innerHTML = '<input />';
    await mount(el);
    const input = el.querySelector('input');
    expect(input?.getAttribute('aria-description')).toBe("We'll never share it Required");
    expect(input?.getAttribute('aria-invalid')).toBe('true');
    // No id references into the shadow root, which would resolve to nothing.
    expect(input?.hasAttribute('aria-describedby')).toBe(false);
  });

  it('clears aria-describedby/aria-invalid when helperText/error are unset', async () => {
    const el = new GhFormField();
    el.for = 'email';
    el.error = 'Required';
    el.innerHTML = '<input />';
    await mount(el);
    expect(el.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');

    el.error = '';
    await el.updateComplete;
    const input = el.querySelector('input');
    expect(input?.getAttribute('aria-invalid')).toBeNull();
    expect(input?.getAttribute('aria-description')).toBeNull();
  });

  it('re-wires onto a dynamically swapped slotted control', async () => {
    const el = new GhFormField();
    el.for = 'email';
    el.error = 'Required';
    el.innerHTML = '<input id="first" />';
    await mount(el);
    expect(el.querySelector('#first')?.getAttribute('aria-invalid')).toBe('true');

    el.innerHTML = '<input id="second" />';
    // slotchange fires asynchronously as a microtask after light DOM mutates.
    await Promise.resolve();
    await el.updateComplete;
    expect(el.querySelector('#second')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('names the slotted control and gives it an id even when `for` is unset', async () => {
    const el = new GhFormField();
    el.label = 'Email';
    el.innerHTML = '<input />';
    await mount(el);
    const input = el.querySelector('input');
    expect(input?.id).not.toBe('');
    expect(input?.getAttribute('aria-label')).toBe('Email');
  });

  it('refreshes the assigned control id when `for` changes after mount', async () => {
    const el = new GhFormField();
    el.for = 'first-id';
    el.innerHTML = '<input />';
    await mount(el);
    expect(el.querySelector('input')?.id).toBe('first-id');

    el.for = 'second-id';
    await el.updateComplete;
    expect(el.querySelector('input')?.id).toBe('second-id');
  });

  // A consumer aria-describedby takes precedence over aria-description in the
  // accessible-description computation, so the helper/error text is then not
  // announced; the consumer's own description wins (documented on the class).
  it('leaves a consumer aria-describedby untouched', async () => {
    const el = new GhFormField();
    el.for = 'email';
    el.error = 'Required';
    el.innerHTML = '<input aria-describedby="external-hint" />';
    await mount(el);
    const input = el.querySelector('input');
    expect(input?.getAttribute('aria-describedby')).toBe('external-hint');
    expect(input?.getAttribute('aria-description')).toBe('Required');

    el.error = '';
    await el.updateComplete;
    expect(el.querySelector('input')?.getAttribute('aria-describedby')).toBe('external-hint');
    expect(el.querySelector('input')?.hasAttribute('aria-description')).toBe(false);
  });

  it('keeps the aria-label of a replacement control the consumer named', async () => {
    const el = new GhFormField();
    el.label = 'Email';
    el.innerHTML = '<input />';
    await mount(el);
    el.innerHTML = '<input aria-label="Email" />';
    await el.updateComplete;
    // Let the slotchange handler run.
    await new Promise((resolve) => setTimeout(resolve, 0));
    el.label = '';
    await el.updateComplete;
    expect(el.querySelector('input')?.getAttribute('aria-label')).toBe('Email');
  });

  it('still names a replacement control that has no aria-label', async () => {
    const el = new GhFormField();
    el.label = 'Email';
    el.innerHTML = '<input />';
    await mount(el);
    el.innerHTML = '<input />';
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.querySelector('input')?.getAttribute('aria-label')).toBe('Email');
  });

  it('hands its attributes over when the control moves to another field', async () => {
    const shipping = new GhFormField();
    shipping.label = 'Shipping';
    shipping.helperText = 'Street address';
    shipping.error = 'Required';
    shipping.innerHTML = '<input />';
    const billing = new GhFormField();
    billing.label = 'Billing';
    await mount(shipping);
    await mount(billing);
    const input = shipping.querySelector('input') as HTMLInputElement;
    billing.appendChild(input);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(input.getAttribute('aria-label')).toBe('Billing');
    expect(input.hasAttribute('aria-description')).toBe(false);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('releases its attributes when the control is removed', async () => {
    const el = new GhFormField();
    el.label = 'Email';
    el.innerHTML = '<input />';
    await mount(el);
    const input = el.querySelector('input') as HTMLInputElement;
    input.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(input.hasAttribute('aria-label')).toBe(false);
  });

  it('resyncs when its control was replaced while it was detached', async () => {
    const el = new GhFormField();
    el.label = 'Email';
    el.helperText = 'Work address';
    el.innerHTML = '<input />';
    await mount(el);
    const parent = el.parentElement as HTMLElement;
    const oldInput = el.querySelector('input') as HTMLInputElement;
    el.remove();
    el.replaceChildren(document.createElement('input'));
    parent.appendChild(el);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const newInput = el.querySelector('input') as HTMLInputElement;
    expect(newInput.getAttribute('aria-label')).toBe('Email');
    expect(newInput.getAttribute('aria-description')).toBe('Work address');
    expect(oldInput.hasAttribute('aria-label')).toBe(false);
    expect(oldInput.hasAttribute('aria-description')).toBe(false);
  });

  it('gives back a consumer aria-invalid when the errored control leaves', async () => {
    const el = new GhFormField();
    el.error = 'Required';
    el.innerHTML = '<input aria-invalid="true" />';
    await mount(el);
    const input = el.querySelector('input') as HTMLInputElement;
    input.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('gives back a consumer aria-invalid when the error clears', async () => {
    const el = new GhFormField();
    el.error = 'Required';
    el.innerHTML = '<input aria-invalid="grammar" />';
    await mount(el);
    const input = el.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    el.error = 'Still required';
    await el.updateComplete;
    el.error = '';
    await el.updateComplete;
    expect(input.getAttribute('aria-invalid')).toBe('grammar');
  });

  it('takes its attributes away when label, helper-text and error are removed', async () => {
    const el = new GhFormField();
    el.setAttribute('label', 'Email');
    el.setAttribute('helper-text', 'Work address');
    el.setAttribute('error', 'Required');
    el.innerHTML = '<input />';
    await mount(el);
    const input = el.querySelector('input') as HTMLInputElement;
    el.removeAttribute('label');
    el.removeAttribute('helper-text');
    el.removeAttribute('error');
    await el.updateComplete;
    expect(input.hasAttribute('aria-label')).toBe(false);
    expect(input.hasAttribute('aria-description')).toBe(false);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(el.shadowRoot?.querySelector('label, .helper, .error')).toBeNull();
    el.setAttribute('label', 'Work email');
    await el.updateComplete;
    expect(input.getAttribute('aria-label')).toBe('Work email');
  });

  // Controls that read the host aria-label during render must re-render when the
  // field changes it, or the hidden visible label and the spoken name diverge.
  for (const tag of ['gh-checkbox', 'gh-radio', 'gh-switch', 'gh-slider', 'gh-input-otp']) {
    it(`renames a wrapped ${tag} when its label changes`, async () => {
      const el = new GhFormField();
      el.label = 'Subscribe';
      el.helperText = 'Weekly';
      el.appendChild(document.createElement(tag));
      await mount(el);
      const control = el.querySelector(tag) as HTMLElement & { updateComplete: Promise<boolean> };
      await control.updateComplete;
      const inner = () => control.shadowRoot?.querySelector('[aria-label]');
      expect(inner()?.getAttribute('aria-label')).toBe('Subscribe');
      expect(inner()?.getAttribute('aria-description')).toBe('Weekly');
      el.label = 'Send offers';
      await el.updateComplete;
      await control.updateComplete;
      expect(inner()?.getAttribute('aria-label')).toBe('Send offers');
    });
  }

  it('never replaces an aria-description the consumer set', async () => {
    const el = new GhFormField();
    el.error = 'Required';
    el.innerHTML = '<input aria-description="Use your work address" />';
    await mount(el);
    expect(el.querySelector('input')?.getAttribute('aria-description')).toBe(
      'Use your work address',
    );
  });

  it('preserves an externally set aria-invalid when it never asserts an error itself', async () => {
    const el = new GhFormField();
    el.for = 'email';
    el.innerHTML = '<input aria-invalid="true" />';
    await mount(el);
    expect(el.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
  });
});
