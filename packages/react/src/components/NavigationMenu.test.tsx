import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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

  it('renders a link description under its label', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.click(productsTrigger());
    expect(screen.getByRole('menuitem', { name: /Reports/ })).toHaveTextContent('Weekly summaries');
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
});
