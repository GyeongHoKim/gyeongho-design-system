import { Button } from '@ghds/react-native/button';
import { Toast, Toaster, toast } from '@ghds/react-native/toast';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const meta: Meta<typeof Toast> = {
  title: 'Components/Toast',
  component: Toast,
};

export default meta;
type Story = StoryObj<typeof Toast>;

export const Default: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button label="Show toast" onPress={() => setOpen(true)} />
        {open && (
          <Toast
            variant="success"
            title="Saved"
            description="Your changes have been saved."
            onDismiss={() => setOpen(false)}
          />
        )}
      </>
    );
  },
};

/**
 * A toast shown by the `Toaster`. Like the React and Web Components toasters it
 * leaves the page usable: the focus stays where it was, and the page under the
 * toaster region still takes clicks (GHD-124).
 */
export const WithToaster: Story = {
  render: () => {
    const [saves, setSaves] = useState(0);
    return (
      <>
        <Button
          label="Save"
          onPress={() => {
            setSaves((n) => n + 1);
            toast.success({
              title: 'Saved',
              description: 'Your changes have been saved.',
              duration: 0,
            });
          }}
        />
        <Button label={`Saved ${saves} times`} onPress={() => {}} />
        <Toaster />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const save = await canvas.findByRole('button', { name: 'Save' });
    await userEvent.click(save);
    await expect(await within(document.body).findByRole('status')).toHaveTextContent('Saved');
    // No modal overlay: nothing marks the page inert, and the focus stays.
    await expect(document.querySelector('[aria-modal]')).toBeNull();
    await waitFor(() => expect(save).toHaveFocus());
    // The page under the toaster region still gets the click.
    const box = save.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    await expect(save.contains(hit)).toBe(true);
    // On a wide screen the toast's row is wider than the card; it lets clicks through too.
    const card = within(document.body).getByRole('status');
    await expect(getComputedStyle(card.parentElement as HTMLElement).pointerEvents).toBe('none');
    await expect(getComputedStyle(card).pointerEvents).toBe('auto');
    await userEvent.click(save);
    await expect(await canvas.findByRole('button', { name: 'Saved 2 times' })).toBeVisible();
    // The toasts themselves still take clicks.
    for (const dismiss of within(document.body).getAllByRole('button', { name: 'Dismiss' })) {
      await userEvent.click(dismiss);
    }
    await waitFor(() => expect(within(document.body).queryByRole('status')).toBeNull());
  },
};
