import '@ghds/web-components/combobox';
import type { GhCombobox, GhSelectOption } from '@ghds/web-components/combobox';
import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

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

const LONG_OPTIONS: GhSelectOption[] = Array.from({ length: 60 }, (_, i) => ({
  value: `option-${i + 1}`,
  label: `Option ${i + 1}`,
}));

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

/** The visible label names the input, and clicking it focuses the input. */
export const LabelFocusesInput: Story = {
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('gh-combobox')?.shadowRoot;
    const input = root?.querySelector('input') as HTMLInputElement;
    await expect(input).toHaveAccessibleName('Favourite fruit');
    await userEvent.click(root?.querySelector('label') as HTMLLabelElement);
    await expect(root?.activeElement).toBe(input);
    await expect(input).toHaveAttribute('aria-expanded', 'true');
  },
};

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

/** Opening the list again after a selection shows every option, not only the selected one (GHD-116). */
export const ReopenAfterSelection: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('gh-combobox') as GhCombobox;
    const input = host.shadowRoot?.querySelector('input') as HTMLInputElement;
    const options = () => host.shadowRoot?.querySelectorAll('[role="option"]').length;
    await userEvent.click(input);
    await userEvent.keyboard('ban');
    await waitFor(() => expect(options()).toBe(1));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'));
    await expect(host.value).toBe('banana');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
    await waitFor(() => expect(options()).toBe(OPTIONS.length));
    await expect(input).toHaveValue('Banana');
  },
};

/** A long list stays inside the window and scrolls; the outline stays around the panel (GHD-129). */
export const LongList: Story = {
  render: (args) =>
    html`<gh-combobox label=${args.label} placeholder=${args.placeholder} .options=${LONG_OPTIONS}></gh-combobox>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('gh-combobox') as GhCombobox;
    await userEvent.click(host.shadowRoot?.querySelector('input') as HTMLInputElement);
    const panel = host.shadowRoot?.querySelector('gh-select-listbox') as HTMLElement;
    await waitFor(() => expect(panel.getBoundingClientRect().height).toBeGreaterThan(0));
    await waitFor(() =>
      expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight),
    );
  },
};
