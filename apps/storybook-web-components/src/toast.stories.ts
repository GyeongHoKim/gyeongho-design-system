import type { Meta, StoryObj } from '@storybook/web-components';
import '@ghds/web-components/button';
import '@ghds/web-components/toast';
import { toast } from '@ghds/web-components/toaster';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';

const meta: Meta = {
  title: 'Components/Toast',
  tags: ['autodocs'],
  render: () => html`
    <gh-button
      @click=${() => {
        const t = document.getElementById('demo-toast') as (HTMLElement & { open: boolean }) | null;
        if (t) t.open = true;
      }}
      >Show toast</gh-button
    >
    <gh-toast
      id="demo-toast"
      variant="success"
      heading="Saved"
      .duration=${0}
      @close=${(e: Event) => {
        (e.currentTarget as HTMLElement & { open: boolean }).open = false;
      }}
      >Your changes have been saved.</gh-toast
    >
  `,
};

export default meta;
type Story = StoryObj;

export const Default: Story = {};

/** The element that really has the focus, through shadow roots. */
function deepActive(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

/**
 * A toast raised through `<gh-toaster>`. Dismissing the toast that has the
 * focus returns the focus to where it came from, not to `body` (GHD-126).
 */
export const DismissReturnsFocus: Story = {
  render: () => html`
    <button type="button" @click=${() => toast.success('Saved', { duration: 0 })}>Save</button>
    <gh-toaster></gh-toaster>
  `,
  play: async ({ canvasElement }) => {
    const save = canvasElement.querySelector('button') as HTMLButtonElement;
    save.focus();
    save.click();
    const toaster = canvasElement.querySelector('gh-toaster') as HTMLElement & {
      updateComplete: Promise<boolean>;
    };
    await toaster.updateComplete;
    const item = toaster.shadowRoot?.querySelector('gh-toast') as HTMLElement & {
      updateComplete: Promise<boolean>;
    };
    await item.updateComplete;
    const close = item.shadowRoot?.querySelector('button.close') as HTMLButtonElement;
    await expect(deepActive()).toBe(save);
    close.focus();
    await expect(deepActive()).toBe(close);
    close.click();
    await waitFor(() => expect(toaster.shadowRoot?.querySelector('gh-toast')).toBeNull());
    await expect(deepActive()).toBe(save);
  },
};
