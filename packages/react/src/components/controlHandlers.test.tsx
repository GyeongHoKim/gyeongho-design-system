import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { outlineStroke } from '../test/sketch.js';
import { Checkbox } from './Checkbox.js';
import { Input } from './Input.js';
import { NativeSelect } from './NativeSelect.js';
import { Radio } from './Radio.js';
import { Slider } from './Slider.js';
import { Switch } from './Switch.js';
import { Textarea } from './Textarea.js';
import { Toggle } from './Toggle.js';

interface Handlers {
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

interface ControlCase {
  name: string;
  role: 'checkbox' | 'radio' | 'switch' | 'slider' | 'button';
  focusToken: string;
  renderControl: (handlers: Handlers) => ReactElement;
}

// Each of these controls tracks hover and focus itself to paint its sketch, so it
// has to wrap the consumer's handlers and still call them.
const controls: ControlCase[] = [
  {
    name: 'Checkbox',
    role: 'checkbox',
    focusToken: cssVars.comp.checkbox.stroke.focus,
    renderControl: (handlers) => <Checkbox label="Option" {...handlers} />,
  },
  {
    name: 'Radio',
    role: 'radio',
    focusToken: cssVars.comp.radio.stroke.focus,
    renderControl: (handlers) => <Radio label="Option" value="option" {...handlers} />,
  },
  {
    name: 'Switch',
    role: 'switch',
    focusToken: cssVars.comp.switch.stroke.focus,
    renderControl: (handlers) => <Switch label="Option" {...handlers} />,
  },
  {
    name: 'Slider',
    role: 'slider',
    focusToken: cssVars.comp.slider.thumb.stroke.focus,
    renderControl: (handlers) => <Slider label="Option" {...handlers} />,
  },
  {
    name: 'Toggle',
    role: 'button',
    focusToken: cssVars.comp.toggle.focus.ring,
    renderControl: (handlers) => <Toggle {...handlers}>Option</Toggle>,
  },
];

/** The outline of the closest element around the input that draws one. */
function focusRing(input: HTMLElement): string {
  for (let el: HTMLElement | null = input; el; el = el.parentElement) {
    if (el.style.outline !== '') {
      return el.style.outline;
    }
  }
  return '';
}

describe.each(controls)('$name hover and focus', ({ role, focusToken, renderControl }) => {
  it("still calls the consumer's mouse and focus handlers", async () => {
    const user = userEvent.setup();
    const handlers = {
      onMouseEnter: vi.fn(),
      onMouseLeave: vi.fn(),
      onFocus: vi.fn(),
      onBlur: vi.fn(),
    };
    render(renderControl(handlers));
    const input = screen.getByRole(role, { name: 'Option' });

    await user.hover(input);
    await user.unhover(input);
    await user.tab();
    await user.tab();

    expect(handlers.onMouseEnter).toHaveBeenCalledTimes(1);
    expect(handlers.onMouseLeave).toHaveBeenCalledTimes(1);
    expect(handlers.onFocus).toHaveBeenCalledTimes(1);
    expect(handlers.onBlur).toHaveBeenCalledTimes(1);
  });

  it('draws the focus ring in its focus token only while focused, even with consumer focus handlers', async () => {
    const user = userEvent.setup();
    render(renderControl({ onFocus: vi.fn(), onBlur: vi.fn() }));
    const input = screen.getByRole(role, { name: 'Option' });

    await user.tab();
    expect(input).toHaveFocus();
    expect(focusRing(input)).toContain(focusToken);

    await user.tab();
    expect(focusRing(input)).toBe('none');
  });
});

interface FieldCase {
  name: string;
  role: 'textbox' | 'combobox';
  focusStroke: string;
  renderField: (handlers: Pick<Handlers, 'onFocus' | 'onBlur'>) => ReactElement;
}

// These fields have no hover state and show focus in their sketch outline
// instead of a CSS ring, so they get a suite of their own.
const fields: FieldCase[] = [
  {
    name: 'Input',
    role: 'textbox',
    focusStroke: cssVars.comp.input.stroke.focus,
    renderField: (handlers) => <Input label="Field" {...handlers} />,
  },
  {
    name: 'Textarea',
    role: 'textbox',
    focusStroke: cssVars.comp.textarea.stroke.focus,
    renderField: (handlers) => <Textarea label="Field" {...handlers} />,
  },
  {
    name: 'NativeSelect',
    role: 'combobox',
    focusStroke: cssVars.comp.nativeSelect.stroke.focus,
    renderField: (handlers) => (
      <NativeSelect label="Field" {...handlers}>
        <option>One</option>
      </NativeSelect>
    ),
  },
];

describe.each(fields)('$name focus', ({ role, focusStroke, renderField }) => {
  it('outlines the field in its focus stroke only while focused, and still calls the consumer', async () => {
    const user = userEvent.setup();
    const handlers = { onFocus: vi.fn(), onBlur: vi.fn() };
    const { container } = render(renderField(handlers));
    const field = screen.getByRole(role, { name: 'Field' });
    expect(outlineStroke(container)).not.toBe(focusStroke);

    await user.tab();
    expect(field).toHaveFocus();
    expect(outlineStroke(container)).toBe(focusStroke);
    expect(handlers.onFocus).toHaveBeenCalledTimes(1);

    await user.tab();
    expect(outlineStroke(container)).not.toBe(focusStroke);
    expect(handlers.onBlur).toHaveBeenCalledTimes(1);
  });
});
