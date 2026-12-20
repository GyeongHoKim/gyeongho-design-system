import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { type ComponentType, type ReactNode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

/** The props every modal overlay shares. */
interface ModalOverlayProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  'aria-label'?: string;
  children?: ReactNode;
}

function WithOpener({ Overlay }: { Overlay: ComponentType<ModalOverlayProps> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Overlay open={open} onClose={() => setOpen(false)} title="Settings">
        <button type="button">Confirm</button>
      </Overlay>
    </>
  );
}

/** Cases shared by Modal, Sheet and Drawer, which promise the same modal-dialog behaviour. */
export function describeDialogContract(Overlay: ComponentType<ModalOverlayProps>) {
  describe('dialog contract', () => {
    it('renders nothing when closed', () => {
      render(
        <Overlay open={false} onClose={() => {}} title="Settings">
          <p>Body</p>
        </Overlay>,
      );
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('renders a modal dialog named by its title', () => {
      render(
        <Overlay open onClose={() => {}} title="Settings">
          <p>Body</p>
        </Overlay>,
      );
      const dialog = screen.getByRole('dialog', { name: 'Settings' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveTextContent('Body');
    });

    it('takes its name from aria-label when it has no title (GHD-138)', () => {
      render(
        <Overlay open onClose={() => {}} aria-label="Quick actions">
          <p>Body</p>
        </Overlay>,
      );
      expect(screen.getByRole('dialog')).toHaveAccessibleName('Quick actions');
    });

    it('keeps the visible title as its name when aria-label is also set (GHD-138)', () => {
      render(
        <Overlay open onClose={() => {}} title="Settings" aria-label="Quick actions">
          <p>Body</p>
        </Overlay>,
      );
      expect(screen.getByRole('dialog')).toHaveAccessibleName('Settings');
    });

    it('closes on Escape', async () => {
      const onClose = vi.fn();
      render(
        <Overlay open onClose={onClose} title="Settings">
          <button type="button">Confirm</button>
        </Overlay>,
      );
      await userEvent.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledOnce();
    });

    it.each([{ isComposing: true }, { keyCode: 229 }])(
      'stays open when Escape cancels a composition, with %o (GHD-134)',
      (composing) => {
        const onClose = vi.fn();
        render(
          <Overlay open onClose={onClose} title="Settings">
            <input aria-label="Name" />
          </Overlay>,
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
        <Overlay open onClose={() => {}} title="Settings">
          <button type="button">Confirm</button>
        </Overlay>,
      );
      expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();
    });

    it('returns focus to the opener on close', async () => {
      render(<WithOpener Overlay={Overlay} />);
      const opener = screen.getByRole('button', { name: 'Open' });
      await userEvent.click(opener);
      expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(opener).toHaveFocus();
    });

    it('keeps Tab and Shift+Tab inside the dialog', async () => {
      render(
        <>
          <Overlay open onClose={() => {}} title="Settings">
            <button type="button">First</button>
            <button type="button">Last</button>
          </Overlay>
          <button type="button">Outside</button>
        </>,
      );
      const first = screen.getByRole('button', { name: 'First' });
      const last = screen.getByRole('button', { name: 'Last' });
      await userEvent.tab({ shift: true });
      expect(last).toHaveFocus();
      await userEvent.tab();
      expect(first).toHaveFocus();
    });
  });
}
