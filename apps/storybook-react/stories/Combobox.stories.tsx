import { Combobox, type ComboboxOption } from '@ghds/react/combobox';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { expectActiveOptionInView, LONG_OPTIONS } from './longList';

const OPTIONS: ComboboxOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian', disabled: true },
  { value: 'elderberry', label: 'Elderberry' },
];

const meta = {
  title: 'Components/Combobox',
  component: Combobox,
} satisfies Meta<typeof Combobox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { options: OPTIONS, label: 'Favourite fruit', placeholder: 'Search fruit…' },
};

export const WithValue: Story = {
  args: { options: OPTIONS, label: 'Favourite fruit', defaultValue: 'cherry' },
};

/** A disabled field uses the comp.combobox disabled tokens on every platform (GHD-110). */
export const Disabled: Story = {
  args: {
    options: OPTIONS,
    label: 'Favourite fruit',
    placeholder: 'Search fruit…',
    disabled: true,
  },
};

export const DisabledWithValue: Story = {
  args: { options: OPTIONS, label: 'Favourite fruit', defaultValue: 'cherry', disabled: true },
};

export const OnDarkSurface: Story = {
  render: () => (
    <div
      data-theme="dark"
      style={{ background: 'var(--sys-color-bg-surface)', padding: 'var(--sys-spacing-lg)' }}
    >
      <Combobox options={OPTIONS} label="Favourite fruit" placeholder="Search fruit…" />
    </div>
  ),
};

/** The disabled tokens in the dark theme (GHD-110). */
export const DisabledOnDarkSurface: Story = {
  render: () => (
    <div
      data-theme="dark"
      style={{ background: 'var(--sys-color-bg-surface)', padding: 'var(--sys-spacing-lg)' }}
    >
      <div style={{ display: 'flex', gap: 'var(--sys-spacing-lg)' }}>
        <Combobox options={OPTIONS} label="Favourite fruit" placeholder="Search fruit…" disabled />
        <Combobox options={OPTIONS} label="Favourite fruit" defaultValue="cherry" disabled />
      </div>
    </div>
  ),
};

/** Opening the list again after a selection starts at the selected option (GHD-128). */
export const ReopenAfterSelection: Story = {
  args: { options: OPTIONS, label: 'Favourite fruit', placeholder: 'Search fruit…' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('combobox', { name: 'Favourite fruit' });
    await userEvent.type(input, 'che');
    await userEvent.keyboard('{Enter}');
    await expect(input).toHaveValue('Cherry');
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getAllByRole('option')).toHaveLength(OPTIONS.length);
    const cherry = canvas.getByRole('option', { name: 'Cherry' });
    await expect(input).toHaveAttribute('aria-activedescendant', cherry.id);
  },
};

/** A long list opens at the selected option, and scrolls as the arrow keys move (GHD-131). */
export const LongList: Story = {
  args: { options: LONG_OPTIONS, label: 'Option', defaultValue: 'option-40' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('combobox', { name: 'Option' });
    await userEvent.click(input);
    await expectActiveOptionInView(input, 'Option 40');
    await userEvent.keyboard('{ArrowDown>15/}');
    await expectActiveOptionInView(input, 'Option 55');
    await userEvent.clear(input);
    await expectActiveOptionInView(input, 'Option 1');
    await userEvent.keyboard('{ArrowDown>29/}');
    await expectActiveOptionInView(input, 'Option 30');
  },
};
