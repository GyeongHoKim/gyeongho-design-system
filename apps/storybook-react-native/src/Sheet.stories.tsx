import { Button } from '@ghds/react-native/button';
import { Sheet, type SheetSide } from '@ghds/react-native/sheet';
import { Text } from '@ghds/react-native/theme';
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

const meta: Meta<typeof Sheet> = {
  title: 'Components/Sheet',
  component: Sheet,
};

export default meta;
type Story = StoryObj<typeof Sheet>;

function Demo({ side }: { side: SheetSide }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label={`Open ${side} sheet`} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} side={side} title="Filters">
        <Text>Refine the results using the controls here.</Text>
        <Button label="Close" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

export const Right: Story = { render: () => <Demo side="right" /> };

/** The open sheet, so the a11y check covers it (GHD-117). */
export const Open: Story = {
  ...Right,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole('button', { name: 'Open right sheet' }),
    );
    const dialogs = await within(document.body).findAllByRole('dialog', { name: 'Filters' });
    await expect(dialogs.length).toBeGreaterThan(0);
  },
};
