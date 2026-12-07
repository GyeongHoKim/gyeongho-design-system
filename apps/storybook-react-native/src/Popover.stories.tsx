import { Popover } from '@ghds/react-native/popover';
import { Text } from '@ghds/react-native/theme';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';

const meta: Meta<typeof Popover> = {
  title: 'Components/Popover',
  component: Popover,
  args: {
    triggerLabel: 'Dimensions',
    trigger: <Text>Dimensions</Text>,
    children: <Text>Set the width and height of the panel.</Text>,
  },
};

export default meta;
type Story = StoryObj<typeof Popover>;

export const Default: Story = {};

/** The open panel, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Dimensions' }));
    const dialogs = await within(document.body).findAllByRole('dialog', { name: 'Dimensions' });
    await expect(dialogs.length).toBeGreaterThan(0);
  },
};
