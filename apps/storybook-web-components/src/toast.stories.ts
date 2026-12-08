import type { Meta, StoryObj } from '@storybook/web-components';
import '@ghds/web-components/button';
import '@ghds/web-components/toast';
import type { GhToaster } from '@ghds/web-components/toaster';
import '@ghds/web-components/toaster';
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
    <button
      type="button"
      @click=${(event: Event) => {
        // This story's own toaster: on the docs page another one mounts after it.
        const toaster = (event.currentTarget as HTMLElement).nextElementSibling as GhToaster;
        toaster.show({ message: 'Saved', variant: 'success', duration: 0 });
      }}
    >
      Save
    </button>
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

/**
 * Raising a toast with the id of the one that has the focus replaces it and
 * moves it to the end of the stack; the focus stays on its Dismiss button, and
 * dismissing it then still returns the focus to where it came from.
 */
export const ReplaceKeepsFocus: Story = {
  render: () => html`
    <button type="button">Upload</button>
    <gh-toaster></gh-toaster>
  `,
  play: async ({ canvasElement }) => {
    const upload = canvasElement.querySelector('button') as HTMLButtonElement;
    const toaster = canvasElement.querySelector('gh-toaster') as HTMLElement & {
      updateComplete: Promise<boolean>;
      show(options: { id?: string; message: string; duration: number }): string;
      clear(): void;
    };
    const id = toaster.show({ message: 'Uploading…', duration: 0 });
    toaster.show({ message: 'Other', duration: 0 });
    await toaster.updateComplete;
    const item = toaster.shadowRoot?.querySelector('gh-toast') as HTMLElement & {
      updateComplete: Promise<boolean>;
    };
    await item.updateComplete;
    const close = item.shadowRoot?.querySelector('button.close') as HTMLButtonElement;
    upload.focus();
    close.focus();
    await expect(deepActive()).toBe(close);
    toaster.show({ id, message: 'Uploaded', duration: 0 });
    await toaster.updateComplete;
    await expect(deepActive()).toBe(close);
    close.click();
    await toaster.updateComplete;
    await expect(deepActive()).toBe(upload);
    toaster.clear();
  },
};
