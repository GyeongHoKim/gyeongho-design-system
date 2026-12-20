import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toPx } from '../lib/units.js';
import { expectPanelAt, stubBox, stubViewport, TRIGGER_BOX } from '../test/floating.js';
import { duplicateKeyWarnings } from '../test/keyWarnings.js';
import { NavigationMenu, type NavigationMenuItem } from './NavigationMenu.js';

const ITEMS: NavigationMenuItem[] = [
  { label: 'Home', href: '/', active: true },
  {
    label: 'Products',
    links: [
      { label: 'Analytics', href: '/analytics' },
      { label: 'Reports', href: '/reports', description: 'Weekly summaries' },
    ],
  },
  { label: 'About', href: '/about' },
];

const productsTrigger = () => screen.getByRole('button', { name: /Products/ });

describe('NavigationMenu', () => {
  it('renders a labelled nav with links and disclosure triggers', () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(productsTrigger()).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('opens the dropdown panel on click', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.click(productsTrigger());
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: 'Analytics' })).toHaveAttribute(
      'href',
      '/analytics',
    );
  });

  it('closes when its open trigger is clicked again', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.click(productsTrigger());
    await userEvent.click(productsTrigger());
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('keeps the panel open when the click follows the hover that opened it', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.hover(productsTrigger());
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(productsTrigger());
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes on a click when the keyboard opened the panel after an earlier hover', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.hover(productsTrigger());
    await userEvent.unhover(productsTrigger());
    productsTrigger().focus();
    await userEvent.keyboard('{Enter}');
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(productsTrigger());
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders a link description under its label', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.click(productsTrigger());
    expect(screen.getByRole('menuitem', { name: /Reports/ })).toHaveTextContent('Weekly summaries');
  });

  it('renders entries and links that share a label or href, with no duplicate keys', async () => {
    const warnings = await duplicateKeyWarnings(async () => {
      render(
        <NavigationMenu
          aria-label="Primary"
          items={[
            { label: 'Soon', href: '#' },
            { label: 'Soon', href: '#' },
            {
              label: 'More',
              links: [
                { label: 'Draft', href: '#' },
                { label: 'Draft', href: '#' },
              ],
            },
          ]}
        />,
      );
      expect(screen.getAllByRole('link', { name: 'Soon' })).toHaveLength(2);
      await userEvent.click(screen.getByRole('button', { name: /More/ }));
      expect(screen.getAllByRole('menuitem', { name: 'Draft' })).toHaveLength(2);
    });
    expect(warnings).toHaveLength(0);
  });

  it('opens the panel with ArrowDown on a trigger', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    productsTrigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Products' })).toBeInTheDocument();
  });

  it('closes with Escape on the trigger', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    productsTrigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Escape}');
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes with Escape inside the panel and refocuses its trigger', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    productsTrigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    screen.getByRole('menuitem', { name: 'Analytics' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(productsTrigger()).toHaveFocus();
  });

  it('closes when the pointer leaves the entry', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.hover(productsTrigger());
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.unhover(productsTrigger());
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on a pointer press outside the panel', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    productsTrigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.click(document.body);
    expect(productsTrigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('sizes the dropdown panel from the comp.navigationMenu.panel.minWidth token', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.click(productsTrigger());
    expect(screen.getByRole('menu', { name: 'Products' }).style.minWidth).toBe(
      tokens.comp.navigationMenu.panel.minWidth,
    );
  });

  describe('placement', () => {
    beforeEach(stubViewport);
    afterEach(() => vi.restoreAllMocks());

    const gap = toPx(tokens.sys.spacing.xs);

    it('opens the panel below its trigger, sys.spacing.xs away', async () => {
      render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
      stubBox(productsTrigger(), TRIGGER_BOX);
      await userEvent.click(productsTrigger());
      const { x, y, height } = TRIGGER_BOX;
      await expectPanelAt(screen.getByRole('menu'), x, y + height + gap);
    });

    it('moves the shared panel to whichever trigger opened it', async () => {
      const items: NavigationMenuItem[] = [
        ...ITEMS,
        { label: 'Docs', links: [{ label: 'Guides', href: '/guides' }] },
      ];
      render(<NavigationMenu items={items} aria-label="Primary" />);
      const docs = screen.getByRole('button', { name: /Docs/ });
      const docsBox = { ...TRIGGER_BOX, x: TRIGGER_BOX.x + 120 };
      stubBox(productsTrigger(), TRIGGER_BOX);
      stubBox(docs, docsBox);
      await userEvent.click(productsTrigger());
      await userEvent.click(docs);
      await expectPanelAt(screen.getByRole('menu'), docsBox.x, docsBox.y + docsBox.height + gap);
    });
  });

  it('stacks the dropdown panel on the comp.navigationMenu.panel.zIndex layer', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.click(screen.getByRole('button', { name: /Products/ }));
    expect(screen.getByRole('menu').style.zIndex).toBe(
      String(tokens.comp.navigationMenu.panel.zIndex),
    );
  });
});
