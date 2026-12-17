import '@ghds/web-components/date-picker';
import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';

/** Today as an ISO `YYYY-MM-DD` string, in local time. */
function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

const meta: Meta = {
  title: 'Components/DatePicker',
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<gh-date-picker label="Due date"></gh-date-picker>`,
};

export const WithValue: Story = {
  render: () => html`<gh-date-picker label="Due date" value=${todayISO()}></gh-date-picker>`,
};

/** A disabled field uses the comp.datePicker disabled tokens on every platform (GHD-144). */
export const Disabled: Story = {
  render: () => html`<gh-date-picker label="Due date" disabled></gh-date-picker>`,
};

export const DisabledWithValue: Story = {
  render: () =>
    html`<gh-date-picker label="Due date" value=${todayISO()} disabled></gh-date-picker>`,
};

export const OnDarkSurface: Story = {
  render: () => html`
    <div
      data-theme="dark"
      style="background: var(--sys-color-bg-surface); padding: var(--sys-spacing-lg);"
    >
      <gh-date-picker label="Due date" value=${todayISO()}></gh-date-picker>
    </div>
  `,
};

/** The disabled tokens in the dark theme (GHD-144). */
export const DisabledOnDarkSurface: Story = {
  render: () => html`
    <div
      data-theme="dark"
      style="background: var(--sys-color-bg-surface); padding: var(--sys-spacing-lg); display: flex; flex-wrap: wrap; gap: var(--sys-spacing-lg);"
    >
      <gh-date-picker label="Due date" disabled></gh-date-picker>
      <gh-date-picker label="Due date" value=${todayISO()} disabled></gh-date-picker>
    </div>
  `,
};
