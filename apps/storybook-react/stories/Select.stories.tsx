import { Select, SelectOption } from '@ghds/react/select';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { expectActiveOptionInView, expectInList, LONG_OPTIONS } from './longList';

const meta = {
  title: 'Components/Select',
  component: Select,
  args: { label: 'Fruit', placeholder: 'Choose a fruit' },
  render: (args) => (
    <Select {...args}>
      <SelectOption value="apple">Apple</SelectOption>
      <SelectOption value="banana">Banana</SelectOption>
      <SelectOption value="cherry" disabled>
        Cherry
      </SelectOption>
      <SelectOption value="date">Date</SelectOption>
    </Select>
  ),
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = {
  args: { defaultValue: 'banana' },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'banana' },
};

/** A disabled placeholder takes the disabled text colour, like a disabled value (GHD-115). */
export const DisabledPlaceholder: Story = {
  args: { disabled: true },
};

/** The active and disabled placeholder colours in the dark theme (GHD-115). */
export const PlaceholderDark: Story = {
  render: (args) => (
    <div
      data-theme="dark"
      style={{
        display: 'flex',
        gap: 'var(--sys-spacing-lg)',
        background: 'var(--sys-color-bg-surface)',
        padding: 'var(--sys-spacing-lg)',
      }}
    >
      <Select {...args} />
      <Select {...args} disabled />
    </div>
  ),
};

/**
 * Forces the panel open for Chromatic — a plain render only ever captures the
 * closed trigger, and the floating panel (shadow/elevation, selected/disabled
 * option colors) is otherwise never visually snapshotted.
 */
export const Open: Story = {
  args: { defaultValue: 'banana' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
  },
};

export const OpenDark: Story = {
  args: { defaultValue: 'banana' },
  render: (args) => (
    <div
      data-theme="dark"
      style={{ background: 'var(--sys-color-bg-surface)', padding: 'var(--sys-spacing-lg)' }}
    >
      <Select {...args}>
        <SelectOption value="apple">Apple</SelectOption>
        <SelectOption value="banana">Banana</SelectOption>
        <SelectOption value="cherry" disabled>
          Cherry
        </SelectOption>
        <SelectOption value="date">Date</SelectOption>
      </Select>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
  },
};

export const KeyboardInteraction: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('combobox');
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Enter}');
    await expect(trigger).toHaveTextContent('Apple');
  },
};

/** A long list opens at the selected option, and scrolls as the arrow keys move (GHD-131). */
export const LongList: Story = {
  args: { label: 'Option', defaultValue: 'option-40' },
  render: (args) => (
    <Select {...args}>
      {LONG_OPTIONS.map(({ value, label }) => (
        <SelectOption key={value} value={value}>
          {label}
        </SelectOption>
      ))}
    </Select>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('combobox');
    await userEvent.click(trigger);
    await waitFor(() => expectInList(canvas.getByRole('option', { name: 'Option 40' })));
    await userEvent.keyboard('{End}');
    await expectActiveOptionInView(trigger, 'Option 60');
    await userEvent.keyboard('{Home}');
    await expectActiveOptionInView(trigger, 'Option 1');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(trigger);
    await waitFor(() => expectInList(canvas.getByRole('option', { name: 'Option 40' })));
    await userEvent.keyboard('{Home}{ArrowDown>29/}');
    await expectActiveOptionInView(trigger, 'Option 30');
  },
};
