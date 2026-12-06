import { Combobox } from '@ghds/react-native/combobox';
import type { Meta, StoryObj } from '@storybook/react';
import { fn } from 'storybook/test';

const OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian', disabled: true },
  { value: 'elderberry', label: 'Elderberry' },
];

const meta: Meta<typeof Combobox> = {
  title: 'Components/Combobox',
  component: Combobox,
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
