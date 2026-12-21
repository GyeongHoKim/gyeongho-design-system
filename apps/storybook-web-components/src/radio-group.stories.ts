import type { GhRadio } from '@ghds/web-components/radio';
import type { Meta, StoryObj } from '@storybook/web-components';
import '@ghds/web-components/radio-group';
import '@ghds/web-components/radio';
import { html } from 'lit';
import { expect, userEvent } from 'storybook/test';

interface RadioGroupArgs {
  label: string;
  layout: 'row' | 'column';
  disabled: boolean;
}

const meta: Meta<RadioGroupArgs> = {
  title: 'Components/RadioGroup',
  tags: ['autodocs'],
  render: (args) => html`
    <gh-radio-group label=${args.label} layout=${args.layout} ?disabled=${args.disabled}>
      <gh-radio label="Small" name="size" value="sm" checked></gh-radio>
      <gh-radio label="Medium" name="size" value="md"></gh-radio>
      <gh-radio label="Large" name="size" value="lg"></gh-radio>
    </gh-radio-group>
  `,
  args: { label: 'Size', layout: 'column', disabled: false },
  argTypes: {
    layout: { control: 'inline-radio', options: ['row', 'column'] },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<RadioGroupArgs>;

/** The native input that takes a click on the control's box. */
function requireInput(control: Element): HTMLInputElement {
  const input = control.shadowRoot?.querySelector('input');
  if (!input) {
    throw new Error('input not rendered');
  }
  return input;
}

export const Default: Story = {};

export const Row: Story = { args: { layout: 'row' } };

/** `disabled` on the group alone disables every slotted `<gh-radio>`. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    for (const radio of canvasElement.querySelectorAll<GhRadio>('gh-radio')) {
      await expect(radio.matches(':disabled')).toBe(true);
      const checked = radio.checked;
      await userEvent.click(requireInput(radio), { pointerEventsCheck: 0 });
      await expect(radio.checked).toBe(checked);
    }
  },
};
