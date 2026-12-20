import type { GhCheckbox } from '@ghds/web-components/checkbox';
import type { Meta, StoryObj } from '@storybook/web-components';
import '@ghds/web-components/checkbox-group';
import '@ghds/web-components/checkbox';
import { html } from 'lit';
import { expect, userEvent } from 'storybook/test';

interface CheckboxGroupArgs {
  label: string;
  layout: 'row' | 'column';
  disabled: boolean;
}

const meta: Meta<CheckboxGroupArgs> = {
  title: 'Components/CheckboxGroup',
  tags: ['autodocs'],
  render: (args) => html`
    <gh-checkbox-group label=${args.label} layout=${args.layout} ?disabled=${args.disabled}>
      <gh-checkbox label="Red" value="red" checked></gh-checkbox>
      <gh-checkbox label="Green" value="green"></gh-checkbox>
      <gh-checkbox label="Blue" value="blue"></gh-checkbox>
    </gh-checkbox-group>
  `,
  args: { label: 'Favorite colors', layout: 'column', disabled: false },
  argTypes: {
    layout: { control: 'inline-radio', options: ['row', 'column'] },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<CheckboxGroupArgs>;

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

/** `disabled` on the group alone disables every slotted `<gh-checkbox>`. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    for (const checkbox of canvasElement.querySelectorAll<GhCheckbox>('gh-checkbox')) {
      await expect(checkbox.matches(':disabled')).toBe(true);
      const checked = checkbox.checked;
      await userEvent.click(requireInput(checkbox), { pointerEventsCheck: 0 });
      await expect(checkbox.checked).toBe(checked);
    }
  },
};
