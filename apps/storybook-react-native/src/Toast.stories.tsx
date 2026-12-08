import { Button } from '@ghds/react-native/button';
import { Toast, Toaster, toast } from '@ghds/react-native/toast';
import type { Meta, StoryObj } from '@storybook/react';
import { useEffect, useState } from 'react';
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
    // The toasts persist in a module-level queue; clear them when leaving.
    useEffect(() => () => toast.dismissAll(), []);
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
        <Toaster testID="toaster" />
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
    // No overlay covers the page: it still gets the click.
    const box = save.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    await expect(save.contains(hit)).toBe(true);
    // Inside the toaster region but outside the card, clicks go through to the page.
    const region = within(document.body).getByTestId('toaster');
    const area = region.getBoundingClientRect();
    const [x, y] = [area.left + 2, area.bottom - 2];
    const card = within(document.body).getByRole('status');
    const cardBox = card.getBoundingClientRect();
    await expect(x < cardBox.left || y > cardBox.bottom).toBe(true);
    await expect(region.contains(document.elementFromPoint(x, y))).toBe(false);
    // On a wide screen the toast's row is wider than the card; it lets clicks through too.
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

/**
 * Keyboard: Tab from the page reaches a toast's Dismiss button; dismissing it
 * returns the focus to where it came from, not to `body`, as in React and Web
 * Components (GHD-126).
 */
export const DismissReturnsFocus: Story = {
  render: () => {
    useEffect(() => () => toast.dismissAll(), []);
    return (
      <>
        <Button label="Save" onPress={() => toast.success({ title: 'Saved', duration: 0 })} />
        <Toaster />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const save = within(canvasElement).getByRole('button', { name: 'Save' });
    await userEvent.click(save);
    await waitFor(() => expect(save).toHaveFocus());
    const dismiss = await within(document.body).findByRole('button', { name: 'Dismiss' });
    await userEvent.tab();
    await expect(dismiss).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(within(document.body).queryByRole('status')).toBeNull());
    await expect(save).toHaveFocus();
  },
};
