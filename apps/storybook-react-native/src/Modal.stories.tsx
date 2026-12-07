import { Button } from '@ghds/react-native/button';
import { Modal } from '@ghds/react-native/modal';
import { Text } from '@ghds/react-native/theme';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

const meta: Meta<typeof Modal> = {
  title: 'Components/Modal',
  component: Modal,
};

export default meta;
type Story = StoryObj<typeof Modal>;

export const Default: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button label="Open dialog" onPress={() => setOpen(true)} />
        <Modal open={open} onClose={() => setOpen(false)} title="Delete item?">
          <Text>This action cannot be undone.</Text>
        </Modal>
      </>
    );
  },
};

/** The open dialog, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  ...Default,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole('button', { name: 'Open dialog' }),
    );
    // One dialog: the Modal overlay, not a panel inside it too (GHD-117).
    const dialog = await within(document.body).findByRole('dialog', { name: 'Delete item?' });
    await expect(dialog).toBeVisible();
  },
};
