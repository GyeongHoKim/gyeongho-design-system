import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal.js';

/** A trigger button that opens the modal, so focus restoration can be checked. */
function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Settings">
        <button type="button">Confirm</button>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('renders nothing when closed', () => {
    render(
      <Modal open={false} onClose={() => {}} title="Settings">
        <p>Body</p>
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders a labelled modal dialog when open', () => {
    render(
      <Modal open onClose={() => {}} title="Settings">
        <p>Body</p>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('takes its name from aria-label when it has no title (GHD-138)', () => {
    render(
      <Modal open onClose={() => {}} aria-label="Quick actions">
        <p>Body</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Quick actions');
  });

  it('keeps the visible title as its name when aria-label is also set (GHD-138)', () => {
    render(
      <Modal open onClose={() => {}} title="Settings" aria-label="Quick actions">
        <p>Body</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Settings');
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Settings">
        <button type="button">OK</button>
      </Modal>,
    );
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'stays open when Escape cancels a composition, with %o (GHD-134)',
    (composing) => {
      const onClose = vi.fn();
      render(
        <Modal open onClose={onClose} title="Settings">
          <input aria-label="Name" />
        </Modal>,
      );
      const field = screen.getByRole('textbox', { name: 'Name' });
      fireEvent.keyDown(field, { key: 'Escape', ...composing });
      expect(onClose).not.toHaveBeenCalled();
      fireEvent.keyDown(field, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledOnce();
    },
  );

  it('moves focus into the dialog on open', () => {
    render(
      <Modal open onClose={() => {}} title="Settings">
        <button type="button">Confirm</button>
      </Modal>,
    );
    expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();
  });

  it('restores focus to the trigger on close', async () => {
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger).toHaveFocus();
  });
});
