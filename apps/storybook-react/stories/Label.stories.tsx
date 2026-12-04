import { Label } from '@ghds/react/label';
import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  title: 'Components/Label',
  component: Label,
} satisfies Meta<typeof Label>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'Email address' },
};

export const WithControl: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sys-spacing-xs)' }}>
      <Label htmlFor="story-input">Email address</Label>
      <input id="story-input" style={{ padding: 'var(--sys-spacing-sm)' }} />
    </div>
  ),
};

/**
 * A disabled label belongs to a disabled control: WCAG 1.4.3 exempts the text of
 * an inactive control, and that association is what lets assistive tech (and the
 * axe check) recognise it as inactive (GHD-106).
 */
export const Disabled: Story = {
  args: { children: 'Email address', disabled: true },
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sys-spacing-xs)' }}>
      <Label {...args} htmlFor="story-disabled-input" />
      <input id="story-disabled-input" disabled style={{ padding: 'var(--sys-spacing-sm)' }} />
    </div>
  ),
};

export const OnDarkSurface: Story = {
  render: () => (
    <div
      data-theme="dark"
      style={{ background: 'var(--sys-color-bg-surface)', padding: 'var(--sys-spacing-lg)' }}
    >
      <Label>Email address</Label>
    </div>
  ),
};
