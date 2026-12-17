import { DatePicker, type DatePickerProps } from '@ghds/react-native/date-picker';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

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

/** A disabled field uses the comp.datePicker disabled tokens on every platform (GHD-144). */
export const Disabled: Story = { args: { disabled: true } };

export const DisabledWithValue: Story = { args: { value: new Date(), disabled: true } };

/** The open calendar panel, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  render: (args) => <StatefulDatePicker {...args} value={new Date()} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Due date' }));
    // One dialog: the Modal overlay, not a panel inside it too (GHD-117).
    const dialog = await within(document.body).findByRole('dialog', { name: 'Due date' });
    await expect(dialog).toBeVisible();
  },
};
