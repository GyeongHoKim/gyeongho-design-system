import { NavigationMenu } from '@ghds/react-native/navigation-menu';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, within } from 'storybook/test';

const meta: Meta<typeof NavigationMenu> = {
  title: 'Components/NavigationMenu',
  component: NavigationMenu,
  args: {
    accessibilityLabel: 'Main',
    onSelect: fn(),
    value: 'pricing',
    items: [
      {
        value: 'products',
        label: 'Products',
        links: [
          { value: 'analytics', label: 'Analytics', description: 'Dashboards and reports.' },
          { value: 'crm', label: 'CRM', description: 'Track every customer.' },
        ],
      },
      { value: 'pricing', label: 'Pricing' },
      { value: 'docs', label: 'Docs' },
    ],
  },
};

export default meta;
type Story = StoryObj<typeof NavigationMenu>;

/** A `navigation` landmark with a list of entries, like React and Web Components (GHD-125). */
export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('navigation', { name: 'Main' })).toBeVisible();
    const pricing = canvas.getByRole('link', { name: 'Pricing' });
    await expect(pricing).toHaveAttribute('aria-current', 'page');
    // Keyboard: Enter follows a link and opens an entry's panel.
    const docs = canvas.getByRole('link', { name: 'Docs' });
    docs.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelect).toHaveBeenCalledWith('docs');
    const products = canvas.getByRole('button', { name: 'Products' });
    products.focus();
    await userEvent.keyboard('{Enter}');
    await expect(products).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
  },
};

/** The open panel, so the a11y check covers it (GHD-117, GHD-125). */
export const Open: Story = {
  args: { value: 'crm' },
  play: async ({ canvasElement }) => {
    const products = within(canvasElement).getByRole('button', { name: 'Products' });
    await userEvent.click(products);
    const body = within(document.body);
    await expect(await body.findByRole('dialog', { name: 'Products' })).toBeVisible();
    await expect(body.getByRole('menuitem', { name: /CRM/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  },
};
