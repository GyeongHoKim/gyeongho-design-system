import { HoverCard } from '@ghds/react-native/hover-card';
import { Text } from '@ghds/react-native/theme';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';

const meta: Meta<typeof HoverCard> = {
  title: 'Components/HoverCard',
  component: HoverCard,
  args: {
    triggerLabel: '@ghost',
    trigger: <Text>@ghost</Text>,
    children: <Text>Designer. Draws boxes by hand.</Text>,
  },
};

export default meta;
type Story = StoryObj<typeof HoverCard>;

export const Default: Story = {};

/** The open card, so the a11y check covers it (GHD-117). It opens on long-press. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const trigger = await within(canvasElement).findByRole('button', { name: '@ghost' });
    await userEvent.pointer({ keys: '[MouseLeft>]', target: trigger });
    // One dialog: the Modal overlay, not a panel inside it too (GHD-117).
    const dialog = await within(document.body).findByRole('dialog', { name: '@ghost' });
    await userEvent.pointer({ keys: '[/MouseLeft]', target: trigger });
    await expect(dialog).toBeVisible();
  },
};
