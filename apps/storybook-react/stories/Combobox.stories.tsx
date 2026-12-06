import { Combobox, type ComboboxOption } from '@ghds/react/combobox';
import type { Meta, StoryObj } from '@storybook/react-vite';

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
