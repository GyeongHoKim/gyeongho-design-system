import { ContextMenu, type ContextMenuAction } from '@ghds/react-native/context-menu';
import { Text } from '@ghds/react-native/theme';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, within } from 'storybook/test';

const ITEMS: ContextMenuAction[] = [
  { value: 'copy', label: 'Copy' },
  { value: 'rename', label: 'Rename' },
  { value: 'share', label: 'Share', disabled: true },
  { value: 'delete', label: 'Delete', destructive: true },
];

const meta: Meta<typeof ContextMenu> = {
  title: 'Components/ContextMenu',
  component: ContextMenu,
  args: {
    triggerLabel: 'report.pdf',
    trigger: <Text>report.pdf</Text>,
    items: ITEMS,
    onSelect: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof ContextMenu>;

export const Default: Story = {};

/** The open menu, so the a11y check covers it (GHD-117). It opens on long-press. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const trigger = await within(canvasElement).findByRole('button', { name: 'report.pdf' });
    await userEvent.pointer({ keys: '[MouseLeft>]', target: trigger });
    const menu = await within(document.body).findByRole('menu', { name: 'report.pdf' });
    await userEvent.pointer({ keys: '[/MouseLeft]', target: trigger });
    await expect(within(menu).getAllByRole('menuitem')).toHaveLength(4);
    // A disabled item takes no focus on the web (GHD-117).
    await expect(within(menu).getByRole('menuitem', { name: 'Share' })).not.toHaveAttribute(
      'tabindex',
    );
  },
};
