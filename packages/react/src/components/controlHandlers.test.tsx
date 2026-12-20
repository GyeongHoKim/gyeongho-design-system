import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { InputHTMLAttributes, ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { Checkbox } from './Checkbox.js';
import { Radio } from './Radio.js';
import { Slider } from './Slider.js';
import { Switch } from './Switch.js';

type Handlers = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  'onMouseEnter' | 'onMouseLeave' | 'onFocus' | 'onBlur'
>;

interface ControlCase {
  name: string;
  role: 'checkbox' | 'radio' | 'switch' | 'slider';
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
