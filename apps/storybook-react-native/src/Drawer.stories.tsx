import { Button } from '@ghds/react-native/button';
import { Drawer } from '@ghds/react-native/drawer';
import { Text } from '@ghds/react-native/theme';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

const meta: Meta<typeof Drawer> = {
  title: 'Components/Drawer',
  component: Drawer,
};

export default meta;
type Story = StoryObj<typeof Drawer>;

export const Default: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button label="Open drawer" onPress={() => setOpen(true)} />
        {/* The content has its own Close button (GHD-120). */}
        <Drawer open={open} onClose={() => setOpen(false)} title="Share" closeButton={false}>
          <Text>Send this page to a teammate.</Text>
          <Button label="Close" onPress={() => setOpen(false)} />
        </Drawer>
      </>
    );
  },
};

/** The open drawer, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  ...Default,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole('button', { name: 'Open drawer' }),
    );
    // One dialog: the Modal overlay, not a panel inside it too (GHD-117).
    const dialog = await within(document.body).findByRole('dialog', { name: 'Share' });
    await expect(dialog).toBeVisible();
  },
};
