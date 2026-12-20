import { tokens } from '@ghds/tokens';
import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toPx } from '../lib/units.js';
import { expectPanelAt, stubBox, stubViewport, TRIGGER_BOX } from '../test/floating.js';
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

  it("calls the trigger's own click handler and points it at the open panel", async () => {
    const onClick = vi.fn();
    render(
      <Popover
        trigger={
          <button type="button" onClick={onClick}>
            Open
          </button>
        }
        aria-label="Details"
      >
        <p>Panel content</p>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(trigger).not.toHaveAttribute('aria-controls');
    await userEvent.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute(
      'aria-controls',
      screen.getByRole('dialog', { name: 'Details' }).id,
    );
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

  describe('placement', () => {
    beforeEach(stubViewport);
    afterEach(() => vi.restoreAllMocks());

    const offset = toPx(tokens.comp.popover.offset);

    async function openPanel(placement?: 'top-start') {
      render(
        <Popover
          trigger={<button type="button">Open</button>}
          aria-label="Details"
          placement={placement}
        >
          <p>Panel content</p>
        </Popover>,
      );
      const trigger = screen.getByRole('button', { name: 'Open' });
      stubBox(trigger, TRIGGER_BOX);
      await userEvent.click(trigger);
      return screen.getByRole('dialog', { name: 'Details' });
    }

    it('centres the panel below the trigger, comp.popover.offset away', async () => {
      const { x, y, width, height } = TRIGGER_BOX;
      await expectPanelAt(await openPanel(), x + width / 2, y + height + offset);
    });

    it('follows the placement prop', async () => {
      const { x, y } = TRIGGER_BOX;
      await expectPanelAt(await openPanel('top-start'), x, y - offset);
    });
  });

  it('stacks the panel on the comp.popover.zIndex layer', async () => {
    render(
      <Popover trigger={<button type="button">Open</button>} aria-label="Details">
        <button type="button">Action</button>
      </Popover>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog', { name: 'Details' }).style.zIndex).toBe(
      String(tokens.comp.popover.zIndex),
    );
  });
});
