import { Button } from '@ghds/react-native/button';
import { Command, type CommandItem } from '@ghds/react-native/command';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

const ITEMS: CommandItem[] = [
  { value: 'new-file', label: 'New file', group: 'File' },
  { value: 'open-file', label: 'Open file', group: 'File' },
  { value: 'settings', label: 'Settings', group: 'Preferences' },
  { value: 'theme', label: 'Toggle theme', group: 'Preferences', disabled: true },
];

const meta: Meta<typeof Command> = {
  title: 'Components/Command',
  component: Command,
};

export default meta;
type Story = StoryObj<typeof Command>;

export const Default: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button label="Open command palette" onPress={() => setOpen(true)} />
        <Command
          open={open}
          onClose={() => setOpen(false)}
          items={ITEMS}
          onSelect={() => setOpen(false)}
        />
      </>
    );
  },
};

/** The open palette, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  ...Default,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole('button', { name: 'Open command palette' }),
    );
    const search = await within(document.body).findByRole('textbox', { name: 'Type a command…' });
    await expect(search).toBeVisible();
  },
};
