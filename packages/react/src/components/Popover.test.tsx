import { tokens } from '@ghds/tokens';
import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Popover } from './Popover.js';

describe('Popover', () => {
  it('is closed initially', () => {
    render(
      <Popover trigger={<button type="button">Open</button>} aria-label="Details">
        <p>Panel content</p>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps a ref the consumer put on the trigger', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Popover
        trigger={
          <button type="button" ref={ref}>
            Open
          </button>
        }
        aria-label="Details"
      >
        <p>Panel content</p>
      </Popover>,
    );
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Open' }));
  });

  it('opens on click and moves focus into the panel', async () => {
    render(
      <Popover trigger={<button type="button">Open</button>} aria-label="Details">
        <button type="button">Action</button>
      </Popover>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Action' })).toHaveFocus();
  });

  it('closes on Escape and restores focus to the trigger', async () => {
    render(
      <Popover trigger={<button type="button">Open</button>} aria-label="Details">
        <button type="button">Action</button>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('closes on a pointer press outside the trigger and panel, not inside the panel', async () => {
    render(
      <Popover trigger={<button type="button">Open</button>} aria-label="Details">
        <p>Panel content</p>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(trigger);
    await userEvent.click(screen.getByText('Panel content'));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(document.body);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'stays open when Escape cancels a composition, with %o (GHD-134)',
    async (composing) => {
      render(
        <Popover trigger={<button type="button">Open</button>} aria-label="Details">
          <input aria-label="Name" />
        </Popover>,
      );
      const trigger = screen.getByRole('button', { name: 'Open' });
      await userEvent.click(trigger);
      const field = screen.getByRole('textbox', { name: 'Name' });
      fireEvent.keyDown(field, { key: 'Escape', ...composing });
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      fireEvent.keyDown(field, { key: 'Escape' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    },
  );

  it('sizes the panel from the comp.popover.minWidth token', async () => {
    render(
      <Popover trigger={<button type="button">Open</button>} aria-label="Details">
        <button type="button">Action</button>
      </Popover>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog', { name: 'Details' }).style.minWidth).toBe(
      tokens.comp.popover.minWidth,
    );
  });
});
