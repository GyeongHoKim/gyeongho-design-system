import { DatePicker } from '@ghds/react-native/date-picker';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { fn } from 'storybook/test';

const meta: Meta<typeof DatePicker> = {
  title: 'Components/DatePicker',
  component: DatePicker,
  args: { label: 'Due date', onChange: fn() },
  argTypes: {
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof DatePicker>;

export const Default: Story = {};

export const WithValue: Story = {
  render: (args) => {
    const [date, setDate] = useState<Date | undefined>(new Date());
    return (
      <DatePicker
        {...args}
        value={date}
        onChange={(next) => {
          setDate(next);
          args.onChange?.(next);
        }}
      />
    );
  },
};

export const Disabled: Story = { args: { disabled: true } };
