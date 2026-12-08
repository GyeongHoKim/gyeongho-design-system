import { Popover } from '@ghds/react-native/popover';
import { Text } from '@ghds/react-native/theme';
import type { Meta, StoryObj } from '@storybook/react';
import { act } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

const meta: Meta<typeof Popover> = {
  title: 'Components/Popover',
  component: Popover,
  args: {
    triggerLabel: 'Dimensions',
    trigger: <Text>Dimensions</Text>,
    children: <Text>Set the width and height of the panel.</Text>,
  },
};

export default meta;
type Story = StoryObj<typeof Popover>;

export const Default: Story = {};

/** The open panel, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Dimensions' }));
    // One dialog: the Modal overlay, not a panel inside it too (GHD-117).
    const dialog = await within(document.body).findByRole('dialog', { name: 'Dimensions' });
    await expect(dialog).toBeVisible();
  },
};

/**
 * Touch screen readers have no Escape key, so the panel has a Close button,
 * out of sight until it takes the focus. With nothing else to focus, the panel
 * itself takes the focus as it opens, inside the dialog (GHD-120).
 */
export const CloseButton: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Dimensions' }));
    const dialog = await within(document.body).findByRole('dialog', { name: 'Dimensions' });
    const close = within(dialog).getByRole('button', { name: 'Close popover' });
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    await expect(close).not.toHaveFocus();
    // The button's wrapper clips it to a pixel until it takes the focus.
    const shown = () => close.parentElement?.getBoundingClientRect().width ?? 0;
    await expect(shown()).toBeLessThanOrEqual(1);

    const panel = close.parentElement?.parentElement;
    const before = panel?.getBoundingClientRect();

    act(() => close.focus());
    await waitFor(() => expect(shown()).toBeGreaterThan(close.getBoundingClientRect().width / 2));
    // It shows over the panel's corner: the panel keeps its size and place.
    const after = panel?.getBoundingClientRect();
    const button = close.getBoundingClientRect();
    await expect(after?.height).toBe(before?.height);
    await expect(after?.top).toBe(before?.top);
    await expect(button.bottom).toBeLessThanOrEqual(after?.bottom ?? 0);
    await expect(button.right).toBeLessThanOrEqual(after?.right ?? 0);
    await userEvent.click(close);
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  },
};
