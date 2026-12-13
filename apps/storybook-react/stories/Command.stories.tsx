import { Button } from '@ghds/react/button';
import { Command, CommandDialog, type CommandGroup } from '@ghds/react/command';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { userEvent } from 'storybook/test';
import { expectActiveOptionInView, LONG_OPTIONS } from './longList';

const GROUPS: CommandGroup[] = [
  {
    heading: 'Suggestions',
    items: [
      { value: 'calendar', label: 'Calendar' },
      { value: 'search', label: 'Search emoji', keywords: ['icon', 'symbol'] },
      { value: 'calculator', label: 'Calculator' },
    ],
  },
  {
    heading: 'Settings',
    items: [
      { value: 'profile', label: 'Profile' },
      { value: 'billing', label: 'Billing' },
      { value: 'settings', label: 'Settings', disabled: true },
    ],
  },
];

const meta = {
  title: 'Components/Command',
  component: Command,
} satisfies Meta<typeof Command>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Palette: Story = {
  render: () => (
    <div
      style={{
        width: 420,
        border: '2px solid var(--sys-color-border-strong)',
        borderRadius: 'var(--sys-radius-lg)',
        overflow: 'hidden',
      }}
    >
      <Command groups={GROUPS} autoFocus={false} aria-label="Command palette" />
    </div>
  ),
};

export const Dialog: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open command palette</Button>
        <CommandDialog
          open={open}
          onClose={() => setOpen(false)}
          groups={GROUPS}
          aria-label="Command palette"
          onSelect={() => setOpen(false)}
        />
      </>
    );
  },
};

/** A long list scrolls as the arrow keys move, and returns to the top when typing (GHD-131). */
export const LongList: Story = {
  args: { groups: [{ heading: 'Options', items: LONG_OPTIONS }], autoFocus: false },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown>39/}');
    await expectActiveOptionInView(input, 'Option 40');
    await userEvent.type(input, 'o');
    await expectActiveOptionInView(input, 'Option 1');
    await userEvent.keyboard('{ArrowDown>29/}');
    await expectActiveOptionInView(input, 'Option 30');
  },
};
