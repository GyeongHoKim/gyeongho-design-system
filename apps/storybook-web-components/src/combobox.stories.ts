import '@ghds/web-components/combobox';
import type { GhSelectOption } from '@ghds/web-components/combobox';
import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';

interface ComboboxArgs {
  label: string;
  placeholder: string;
  value: string;
  disabled: boolean;
}

const OPTIONS: GhSelectOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian', disabled: true },
  { value: 'elderberry', label: 'Elderberry' },
];

const meta: Meta<ComboboxArgs> = {
  title: 'Components/Combobox',
  tags: ['autodocs'],
  render: (args) =>
    html`<gh-combobox
      label=${args.label}
      placeholder=${args.placeholder}
      .options=${OPTIONS}
      value=${args.value}
      ?disabled=${args.disabled}
    ></gh-combobox>`,
  args: { label: 'Favourite fruit', placeholder: 'Search fruit…', value: '', disabled: false },
  argTypes: {
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<ComboboxArgs>;

export const Default: Story = {};

export const WithValue: Story = { args: { value: 'cherry' } };

/** A disabled field uses the comp.combobox disabled tokens on every platform (GHD-110). */
export const Disabled: Story = { args: { disabled: true } };

export const DisabledWithValue: Story = { args: { value: 'cherry', disabled: true } };

export const OnDarkSurface: Story = {
  render: (args) => html`
    <div data-theme="dark" style="background: var(--sys-color-bg-surface); padding: var(--sys-spacing-lg);">
      <gh-combobox
        label=${args.label}
        placeholder=${args.placeholder}
        .options=${OPTIONS}
        value=${args.value}
        ?disabled=${args.disabled}
      ></gh-combobox>
    </div>
  `,
};

/** The disabled tokens in the dark theme (GHD-110). */
export const DisabledOnDarkSurface: Story = {
  render: (args) => html`
    <div data-theme="dark" style="background: var(--sys-color-bg-surface); padding: var(--sys-spacing-lg); display: flex; gap: var(--sys-spacing-lg);">
      <gh-combobox label=${args.label} placeholder=${args.placeholder} .options=${OPTIONS} disabled></gh-combobox>
      <gh-combobox label=${args.label} .options=${OPTIONS} value="cherry" disabled></gh-combobox>
    </div>
  `,
};
