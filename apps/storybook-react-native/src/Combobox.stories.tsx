import { Combobox, type ComboboxProps } from '@ghds/react-native/combobox';
import type { Meta, StoryObj } from '@storybook/react';
import { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

const OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian', disabled: true },
  { value: 'elderberry', label: 'Elderberry' },
];

/**
 * The Combobox is controlled: keep the chosen value so the trigger shows it,
 * and follow the `value` arg when it changes in the Controls panel.
 */
function Interactive(args: ComboboxProps) {
  const [value, setValue] = useState(args.value);
  useEffect(() => setValue(args.value), [args.value]);
  return (
    <Combobox
      {...args}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        args.onValueChange?.(next);
      }}
    />
  );
}

const meta: Meta<typeof Combobox> = {
  title: 'Components/Combobox',
  component: Combobox,
  render: (args) => <Interactive {...args} />,
  args: {
    label: 'Favourite fruit',
    placeholder: 'Search fruit…',
    options: OPTIONS,
    onValueChange: fn(),
  },
  argTypes: {
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof Combobox>;

export const Default: Story = {};

export const WithValue: Story = { args: { value: 'cherry' } };

/** A disabled field uses the comp.combobox disabled tokens on every platform (GHD-110). */
export const Disabled: Story = { args: { disabled: true } };

export const DisabledWithValue: Story = { args: { value: 'cherry', disabled: true } };

/** Choosing an option shows it on the trigger. */
export const SelectInteraction: Story = {
  args: { testID: 'fruit-combobox' },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByTestId('fruit-combobox');
    await userEvent.click(trigger);
    await userEvent.click(await within(document.body).findByText('Banana'));
    await expect(args.onValueChange).toHaveBeenCalledWith('banana');
    await expect(within(trigger).getByText('Banana')).toBeInTheDocument();
    await expect(within(document.body).queryByRole('listbox')).toBeNull();
  },
};

/** The open panel, so the a11y check covers the listbox and its options (GHD-113). */
export const Open: Story = {
  args: { value: 'banana' },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole('combobox', { name: 'Favourite fruit' }),
    );
    const listbox = await within(document.body).findByRole('listbox', { name: 'Favourite fruit' });
    await expect(within(listbox).getByRole('option', { name: 'Banana' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  },
};

/**
 * Keyboard: Enter opens the panel with the focus in the search box; Escape
 * closes it and returns the focus to the trigger (GHD-122).
 */
export const KeyboardClose: Story = {
  args: { value: 'cherry' },
  play: async ({ canvasElement }) => {
    const trigger = await within(canvasElement).findByRole('combobox', { name: 'Favourite fruit' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const search = await within(document.body).findByRole('textbox', { name: 'Search…' });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(document.body).queryByRole('listbox')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};
