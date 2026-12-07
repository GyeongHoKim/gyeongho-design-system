import { Menu, type MenuItem } from '@ghds/react-native/menu';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';

const ITEMS: MenuItem[] = [
  { value: 'edit', label: 'Edit' },
  { value: 'duplicate', label: 'Duplicate' },
  { value: 'archive', label: 'Archive', disabled: true },
  { value: 'delete', label: 'Delete' },
];

const meta: Meta<typeof Menu> = {
  title: 'Components/Menu',
  component: Menu,
  args: { label: 'Actions', items: ITEMS },
};

export default meta;
type Story = StoryObj<typeof Menu>;

export const Default: Story = {};

/** The open menu, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Actions' }));
    const menu = await within(document.body).findByRole('menu', { name: 'Actions' });
    await expect(within(menu).getAllByRole('menuitem')).toHaveLength(4);
  },
};
