import { Select } from '@ghds/react-native/select';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, within } from 'storybook/test';

const FRUIT_OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
  { value: 'date', label: 'Date' },
];

const meta: Meta<typeof Select> = {
  title: 'Components/Select',
  component: Select,
  args: {
    label: 'Fruit',
    placeholder: 'Choose a fruit',
    options: FRUIT_OPTIONS,
    onValueChange: fn(),
  },
  argTypes: {
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof Select>;

export const Default: Story = {};

export const Selected: Story = { args: { value: 'banana' } };

export const Disabled: Story = { args: { value: 'banana', disabled: true } };

export const PressInteraction: Story = {
  args: { testID: 'fruit-select' },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByTestId('fruit-select');
    await userEvent.click(trigger);
    const option = await within(document.body).findByText('Banana');
    await userEvent.click(option);
    await expect(args.onValueChange).toHaveBeenCalledWith('banana');
  },
};

/** The open panel, so the a11y check covers the listbox and its options (GHD-113). */
export const Open: Story = {
  args: { value: 'banana', testID: 'fruit-select' },
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByTestId('fruit-select'));
    const listbox = await within(document.body).findByRole('listbox', { name: 'Fruit' });
    await expect(within(listbox).getByRole('option', { name: 'Banana' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  },
};
