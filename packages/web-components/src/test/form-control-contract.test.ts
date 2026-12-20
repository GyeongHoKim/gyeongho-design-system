import type { LitElement } from 'lit';
import { afterEach, describe, expect, it } from 'vitest';
import { GhCheckbox } from '../components/checkbox.js';
import { GhCombobox } from '../components/combobox.js';
import { GhDatePicker } from '../components/date-picker.js';
import { GhInput } from '../components/input.js';
import { GhRadio } from '../components/radio.js';
import { GhSelect } from '../components/select.js';
import { GhSlider } from '../components/slider.js';
import { GhSwitch } from '../components/switch.js';
import { GhTextarea } from '../components/textarea.js';
import { GhToggle } from '../components/toggle.js';
import { cleanup, mount } from './fixture.js';
import { internalsOf } from './internals.js';

// What every form control shares: it joins the surrounding <form>, follows a
// disabled fieldset, and passes the host's aria-label and aria-description to
// the element inside it that has the role. Each control's own file tests the
// rest, including how a visible `label` competes with a host aria-label.

interface FormControl extends LitElement {
  disabled: boolean;
  readonly form: HTMLFormElement | null;
  formDisabledCallback(disabled: boolean): void;
}

type ControlCase = [tag: string, create: () => FormControl, controlSelector: string];

/** The controls that pass the host's ARIA to their inner element. */
const ariaControls: ControlCase[] = [
  ['gh-checkbox', () => new GhCheckbox(), 'input'],
  ['gh-combobox', () => new GhCombobox(), 'input'],
  ['gh-date-picker', () => new GhDatePicker(), 'input'],
  ['gh-input', () => new GhInput(), 'input'],
  ['gh-radio', () => new GhRadio(), 'input'],
  ['gh-select', () => new GhSelect(), '[role="combobox"]'],
  ['gh-slider', () => new GhSlider(), 'input'],
  ['gh-switch', () => new GhSwitch(), 'input'],
  ['gh-textarea', () => new GhTextarea(), 'textarea'],
];

const formControls: ControlCase[] = [
  ...ariaControls,
  ['gh-toggle', () => new GhToggle(), 'button'],
];

function controlOf(el: FormControl, selector: string): Element {
  const control = el.shadowRoot?.querySelector(selector);
  if (!control) {
    throw new Error(`no ${selector} in the shadow root`);
  }
  return control;
}

describe.each(formControls)('%s in a form', (_tag, create, controlSelector) => {
  afterEach(cleanup);

  it('reports the form it belongs to', async () => {
    const form = document.createElement('form');
    document.body.append(form);
    const el = create();
    form.append(el);
    await el.updateComplete;
    expect(el.form).toBe(form);
  });

  it('disables its control while its fieldset is disabled, leaving `disabled` alone', async () => {
    const el = await mount(create());
    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(controlOf(el, controlSelector).hasAttribute('disabled')).toBe(true);
    expect(el.disabled).toBe(false);
    expect(el.hasAttribute('disabled')).toBe(false);
  });

  it('enables its control again with its fieldset', async () => {
    const el = await mount(create());
    el.formDisabledCallback(true);
    await el.updateComplete;
    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(controlOf(el, controlSelector).hasAttribute('disabled')).toBe(false);
  });

  it('stays disabled by its own `disabled` after its fieldset is enabled', async () => {
    const el = await mount(create());
    el.disabled = true;
    el.formDisabledCallback(true);
    el.formDisabledCallback(false);
    await el.updateComplete;
    expect(controlOf(el, controlSelector).hasAttribute('disabled')).toBe(true);
  });
});

describe.each(ariaControls)('%s forwarded ARIA', (_tag, create, controlSelector) => {
  afterEach(cleanup);

  it('forwards host aria-label and aria-description and follows their changes', async () => {
    const el = create();
    el.setAttribute('aria-label', 'Email');
    el.setAttribute('aria-description', 'Work address');
    await mount(el);
    const control = controlOf(el, controlSelector);
    expect(control.getAttribute('aria-label')).toBe('Email');
    expect(control.getAttribute('aria-description')).toBe('Work address');

    el.setAttribute('aria-label', 'Work email');
    el.removeAttribute('aria-description');
    await el.updateComplete;
    expect(control.getAttribute('aria-label')).toBe('Work email');
    expect(control.hasAttribute('aria-description')).toBe(false);

    el.removeAttribute('aria-label');
    await el.updateComplete;
    expect(control.hasAttribute('aria-label')).toBe(false);
  });
});

describe('custom states for :state() styling', () => {
  afterEach(cleanup);

  const checkedControls: [string, () => FormControl & { checked: boolean }][] = [
    ['gh-checkbox', () => new GhCheckbox()],
    ['gh-radio', () => new GhRadio()],
    ['gh-switch', () => new GhSwitch()],
  ];

  it.each(checkedControls)(
    '%s matches :state(checked) only while checked',
    async (_tag, create) => {
      const el = await mount(create());
      const { states } = internalsOf(el);
      expect(states.has('checked')).toBe(false);
      el.checked = true;
      await el.updateComplete;
      expect(states.has('checked')).toBe(true);
      el.checked = false;
      await el.updateComplete;
      expect(states.has('checked')).toBe(false);
    },
  );

  it('gh-checkbox matches :state(indeterminate) only while indeterminate', async () => {
    const el = await mount(new GhCheckbox());
    const { states } = internalsOf(el);
    el.indeterminate = true;
    await el.updateComplete;
    expect(states.has('indeterminate')).toBe(true);
    expect(states.has('checked')).toBe(false);
    el.indeterminate = false;
    await el.updateComplete;
    expect(states.has('indeterminate')).toBe(false);
  });

  it('gh-toggle matches :state(pressed) only while pressed', async () => {
    const el = await mount(new GhToggle());
    const { states } = internalsOf(el);
    expect(states.has('pressed')).toBe(false);
    el.pressed = true;
    await el.updateComplete;
    expect(states.has('pressed')).toBe(true);
    el.pressed = false;
    await el.updateComplete;
    expect(states.has('pressed')).toBe(false);
  });
});
