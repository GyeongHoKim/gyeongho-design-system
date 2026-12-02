import { DatePicker, type DatePickerProps } from '@ghds/react-native/date-picker';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { fn } from 'storybook/test';

/** DatePicker is controlled, so the story keeps the picked date in state. */
function StatefulDatePicker(props: DatePickerProps) {
  const [date, setDate] = useState<Date | undefined>(props.value);
  return (
    <DatePicker
      {...props}
      value={date}
      onChange={(next) => {
        setDate(next);
        props.onChange?.(next);
      }}
    />
  );
}

const meta: Meta<typeof DatePicker> = {
  title: 'Components/DatePicker',
  component: DatePicker,
  args: { label: 'Due date', onChange: fn() },
  argTypes: {
    disabled: { control: 'boolean' },
  },
  render: (args) => <StatefulDatePicker {...args} />,
};

export default meta;
type Story = StoryObj<typeof DatePicker>;

export const Default: Story = {};

export const WithValue: Story = {
  render: (args) => <StatefulDatePicker {...args} value={new Date()} />,
};

export const Disabled: Story = { args: { disabled: true } };
