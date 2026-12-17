import { DatePicker } from '@ghds/react/date-picker';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

const meta = {
  title: 'Components/DatePicker',
  component: DatePicker,
} satisfies Meta<typeof DatePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [date, setDate] = useState<Date | undefined>();
    return <DatePicker label="Due date" value={date} onChange={setDate} />;
  },
};

export const WithValue: Story = {
  render: () => {
    const [date, setDate] = useState<Date | undefined>(new Date());
    return <DatePicker label="Due date" value={date} onChange={setDate} />;
  },
};

/** A disabled field uses the comp.datePicker disabled tokens on every platform (GHD-144). */
export const Disabled: Story = {
  args: { label: 'Due date', disabled: true },
};

export const DisabledWithValue: Story = {
  args: { label: 'Due date', defaultValue: new Date(), disabled: true },
};

export const OnDarkSurface: Story = {
  render: () => (
    <div
      data-theme="dark"
      style={{ background: 'var(--sys-color-bg-surface)', padding: 'var(--sys-spacing-lg)' }}
    >
      <DatePicker label="Due date" defaultValue={new Date()} />
    </div>
  ),
};

/** The disabled tokens in the dark theme (GHD-144). */
export const DisabledOnDarkSurface: Story = {
  render: () => (
    <div
      data-theme="dark"
      style={{ background: 'var(--sys-color-bg-surface)', padding: 'var(--sys-spacing-lg)' }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sys-spacing-lg)' }}>
        <DatePicker label="Due date" disabled />
        <DatePicker label="Due date" defaultValue={new Date()} disabled />
      </div>
    </div>
  ),
};
