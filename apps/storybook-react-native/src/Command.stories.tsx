import { Button } from '@ghds/react-native/button';
import { Command, type CommandItem } from '@ghds/react-native/command';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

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

/**
 * Keyboard: the palette opens with the focus in the search box, and Escape
 * returns the focus to the button that opened it (GHD-122).
 */
export const KeyboardClose: Story = {
  ...Default,
  play: async ({ canvasElement }) => {
    const opener = await within(canvasElement).findByRole('button', {
      name: 'Open command palette',
    });
    opener.focus();
    await userEvent.keyboard('{Enter}');
    const search = await within(document.body).findByRole('textbox', { name: 'Type a command…' });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(document.body).queryByRole('textbox')).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
  },
};
