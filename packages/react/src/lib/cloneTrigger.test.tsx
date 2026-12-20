import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cloneTrigger } from './cloneTrigger.js';

describe('cloneTrigger', () => {
  it("runs the component's handler before the trigger's own", () => {
    const calls: string[] = [];
    const trigger = (
      <button type="button" onClick={() => calls.push('trigger')}>
        Open
      </button>
    );
    render(
      cloneTrigger(trigger, {
        ref: createRef(),
        handlers: { onClick: () => calls.push('component') },
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(calls).toEqual(['component', 'trigger']);
  });

  it("keeps the trigger's handlers the component does not add", () => {
    const onFocus = vi.fn();
    const trigger = (
      <button type="button" onFocus={onFocus}>
        Open
      </button>
    );
    render(cloneTrigger(trigger, { ref: createRef(), handlers: { onClick: vi.fn() } }));
    fireEvent.focus(screen.getByRole('button', { name: 'Open' }));
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('attaches the given ref to the trigger', () => {
    const ref = createRef<HTMLElement>();
    render(cloneTrigger(<button type="button">Open</button>, { ref }));
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Open' }));
  });

  it("overrides the trigger's ARIA attributes it is given and keeps the rest", () => {
    const trigger = (
      <button type="button" aria-describedby="hint" aria-controls="menu">
        Open
      </button>
    );
    render(
      cloneTrigger(trigger, {
        ref: createRef(),
        attrs: { 'aria-expanded': true, 'aria-controls': undefined },
      }),
    );
    const button = screen.getByRole('button', { name: 'Open' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).not.toHaveAttribute('aria-controls');
    expect(button).toHaveAttribute('aria-describedby', 'hint');
  });
});
