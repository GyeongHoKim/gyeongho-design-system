import { AlertDialog } from '@ghds/react-native/alert-dialog';
import { Button } from '@ghds/react-native/button';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

const meta: Meta<typeof AlertDialog> = {
  title: 'Components/AlertDialog',
  component: AlertDialog,
};

export default meta;
type Story = StoryObj<typeof AlertDialog>;

export const Default: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button label="Delete file" onPress={() => setOpen(true)} />
        <AlertDialog
          open={open}
          onCancel={() => setOpen(false)}
          onConfirm={() => setOpen(false)}
          title="Delete this file?"
          description="This action cannot be undone."
          confirmLabel="Delete"
          destructive
        />
      </>
    );
  },
};

/** The open dialog, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  ...Default,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole('button', { name: 'Delete file' }),
    );
    const dialog = await within(document.body).findByRole('alertdialog', {
      name: 'Delete this file?',
    });
    await expect(within(dialog).getByRole('button', { name: 'Delete' })).toBeVisible();
  },
};
