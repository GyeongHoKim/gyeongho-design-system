import { Select } from '@ghds/react-native/select';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

const FRUIT_OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
  { value: 'date', label: 'Date' },
];

const meta: Meta<typeof Select> = {
  title: 'Components/Select',
  component: Select,
  args: {
    label: 'Fruit',
    placeholder: 'Choose a fruit',
    options: FRUIT_OPTIONS,
    onValueChange: fn(),
  },
  argTypes: {
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof Select>;

export const Default: Story = {};

export const Selected: Story = { args: { value: 'banana' } };

export const Disabled: Story = { args: { value: 'banana', disabled: true } };

/** A disabled placeholder takes the disabled text colour, like a disabled value (GHD-115). */
export const DisabledPlaceholder: Story = { args: { disabled: true } };

export const PressInteraction: Story = {
  args: { testID: 'fruit-select' },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByTestId('fruit-select');
    await userEvent.click(trigger);
    const option = await within(document.body).findByText('Banana');
    await userEvent.click(option);
    await expect(args.onValueChange).toHaveBeenCalledWith('banana');
  },
};

/** The open panel, so the a11y check covers the listbox and its options (GHD-113). */
export const Open: Story = {
  args: { value: 'banana' },
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('combobox', { name: 'Fruit' }));
    const listbox = await within(document.body).findByRole('listbox', { name: 'Fruit' });
    const banana = within(listbox).getByRole('option', { name: 'Banana' });
    await expect(banana).toHaveAttribute('aria-selected', 'true');
    // Opening focuses the selected option, not the full-viewport scrim (GHD-119).
    await waitFor(() => expect(banana).toHaveFocus());
  },
};

const LONG_OPTIONS = Array.from({ length: 40 }, (_, i) => ({
  value: `option-${i + 1}`,
  label: `Option ${i + 1}`,
}));

/**
 * A list longer than the window: the panel stays inside the window and its
 * options scroll, and opening brings the selected last option into view
 * (GHD-121). The panel stays open for the visual check.
 */
export const LongList: Story = {
  args: {
    label: 'Option',
    placeholder: 'Choose an option',
    options: LONG_OPTIONS,
    value: 'option-40',
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('combobox', { name: 'Option' }));
    const listbox = await within(document.body).findByRole('listbox', { name: 'Option' });
    const selected = within(listbox).getByRole('option', { name: 'Option 40' });
    await waitFor(() => {
      const panel = listbox.getBoundingClientRect();
      const row = selected.getBoundingClientRect();
      expect(panel.bottom).toBeLessThanOrEqual(window.innerHeight);
      expect(row.top).toBeGreaterThanOrEqual(panel.top);
      expect(row.bottom).toBeLessThanOrEqual(panel.bottom);
    });
    // Firefox can focus the scroll area itself; the focus still goes to the option.
    await waitFor(() => expect(selected).toHaveFocus());
    // The scroll area clips what overflows it: leave room for the focus ring.
    const area = selected.parentElement?.parentElement?.getBoundingClientRect();
    const row = selected.getBoundingClientRect();
    await expect(area).toBeDefined();
    if (area) {
      await expect(row.left - area.left).toBeGreaterThanOrEqual(2);
      await expect(area.right - row.right).toBeGreaterThanOrEqual(2);
      await expect(area.bottom - row.bottom).toBeGreaterThanOrEqual(2);
    }
  },
};
