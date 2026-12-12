import { expect, userEvent, waitFor } from 'storybook/test';
import '@ghds/web-components/select';
import type { GhSelect, GhSelectOption } from '@ghds/web-components/select';
import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';

interface SelectArgs {
  label: string;
  placeholder: string;
  value: string;
  disabled: boolean;
}

const FRUIT_OPTIONS: GhSelectOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
  { value: 'date', label: 'Date' },
];

const LONG_OPTIONS: GhSelectOption[] = Array.from({ length: 60 }, (_, i) => ({
  value: `option-${i + 1}`,
  label: `Option ${i + 1}`,
}));

function requireEl<T extends Element>(root: ParentNode | null, selector: string): T {
  const found = root?.querySelector<T>(selector);
  if (!found) {
    throw new Error(`expected to find ${selector}`);
  }
  return found;
}

const meta: Meta<SelectArgs> = {
  title: 'Components/Select',
  tags: ['autodocs'],
  render: (args) =>
    html`<gh-select
      label=${args.label}
      placeholder=${args.placeholder}
      .options=${FRUIT_OPTIONS}
      value=${args.value}
      ?disabled=${args.disabled}
      style="display: inline-block; min-width: 220px;"
    ></gh-select>`,
  args: { label: 'Fruit', placeholder: 'Choose a fruit', value: '', disabled: false },
  argTypes: {
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<SelectArgs>;

export const Default: Story = {};

export const Selected: Story = { args: { value: 'banana' } };

export const Disabled: Story = { args: { value: 'banana', disabled: true } };

/** A disabled placeholder takes the disabled text colour, like a disabled value (GHD-115). */
export const DisabledPlaceholder: Story = { args: { disabled: true } };

/** The active and disabled placeholder colours in the dark theme (GHD-115). */
export const PlaceholderDark: Story = {
  render: (args) => html`
    <div data-theme="dark" style="display: flex; gap: var(--sys-spacing-lg); background: var(--sys-color-bg-surface); padding: var(--sys-spacing-lg);">
      <gh-select label=${args.label} placeholder=${args.placeholder} .options=${FRUIT_OPTIONS}></gh-select>
      <gh-select label=${args.label} placeholder=${args.placeholder} .options=${FRUIT_OPTIONS} disabled></gh-select>
    </div>
  `,
};

/**
 * Forces the panel open for Chromatic — a plain render only ever captures the
 * closed trigger.
 */
export const Open: Story = {
  args: { value: 'banana' },
  play: async ({ canvasElement }) => {
    const host = requireEl<GhSelect>(canvasElement, 'gh-select');
    const trigger = requireEl<HTMLButtonElement>(host.shadowRoot, 'button');
    trigger.click();
    await host.updateComplete;
  },
};

/** A long list stays inside the window and scrolls; the outline stays around the panel (GHD-129). */
export const LongList: Story = {
  render: (args) => html`<gh-select
    label=${args.label}
    placeholder=${args.placeholder}
    .options=${LONG_OPTIONS}
    style="display: inline-block; min-width: 220px;"
  ></gh-select>`,
  play: async ({ canvasElement }) => {
    const host = requireEl<GhSelect>(canvasElement, 'gh-select');
    requireEl<HTMLButtonElement>(host.shadowRoot, 'button').click();
    await host.updateComplete;
    const panel = requireEl<HTMLElement>(host.shadowRoot, 'gh-select-listbox');
    await waitFor(() =>
      expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight),
    );
  },
};

export const OpenDark: Story = {
  args: { value: 'banana' },
  render: (args) => html`
    <div data-theme="dark" style="background: var(--sys-color-bg-surface); padding: var(--sys-spacing-lg);">
      <gh-select
        label=${args.label}
        placeholder=${args.placeholder}
        .options=${FRUIT_OPTIONS}
        value=${args.value}
        style="display: inline-block; min-width: 220px;"
      ></gh-select>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const host = requireEl<GhSelect>(canvasElement, 'gh-select');
    const trigger = requireEl<HTMLButtonElement>(host.shadowRoot, 'button');
    trigger.click();
    await host.updateComplete;
  },
};

export const KeyboardInteraction: Story = {
  name: 'Interaction: keyboard opens and selects',
  play: async ({ canvasElement }) => {
    const host = requireEl<GhSelect>(canvasElement, 'gh-select');
    const trigger = requireEl<HTMLButtonElement>(host.shadowRoot, 'button');
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{Enter}');
    await expect(host.value).toBe('apple');
  },
};
