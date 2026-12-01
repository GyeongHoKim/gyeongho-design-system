import { Calendar, type CalendarProps } from '@ghds/react-native/calendar';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

/** Calendar is controlled, so the story keeps the picked date in state. */
function StatefulCalendar(props: CalendarProps) {
  const [date, setDate] = useState<Date | undefined>(props.value);
  return (
    <Calendar
      {...props}
      value={date}
      onChange={(next) => {
        setDate(next);
        props.onChange?.(next);
      }}
    />
  );
}

const meta: Meta<typeof Calendar> = {
  title: 'Components/Calendar',
  component: Calendar,
  args: { onChange: fn() },
  render: (args) => <StatefulCalendar {...args} />,
};

export default meta;
type Story = StoryObj<typeof Calendar>;

export const Default: Story = {};

export const WithSelection: Story = {
  render: (args) => <StatefulCalendar {...args} value={new Date()} />,
};

export const SelectInteraction: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const today = new Date();
    const tenth = new Date(today.getFullYear(), today.getMonth(), 10);
    const day = await canvas.findByRole('button', { name: tenth.toDateString() });
    await userEvent.click(day);
    await expect(args.onChange).toHaveBeenCalledWith(tenth);
    await expect(day).toHaveAttribute('aria-selected', 'true');
  },
};
