import '@ghds/web-components/calendar';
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
  title: 'Components/Calendar',
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`<gh-calendar></gh-calendar>`,
};

export const WithSelection: Story = {
  render: () => html`<gh-calendar value=${todayISO()}></gh-calendar>`,
};

export const OnDarkSurface: Story = {
  render: () => html`
    <div
      data-theme="dark"
      style="background: var(--sys-color-bg-surface); padding: var(--sys-spacing-lg);"
    >
      <gh-calendar value=${todayISO()}></gh-calendar>
    </div>
  `,
};
