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
      { label: 'Reports', href: '/reports' },
    ],
  },
  { label: 'About', href: '/about' },
];

describe('NavigationMenu', () => {
  it('renders a labelled nav with links and disclosure triggers', () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: /Products/ })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
  });

  it('opens the dropdown panel on click', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    const trigger = screen.getByRole('button', { name: /Products/ });
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: 'Analytics' })).toHaveAttribute(
      'href',
      '/analytics',
    );
  });

  it('sizes the dropdown panel from the comp.navigationMenu.panel.minWidth token', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.click(screen.getByRole('button', { name: /Products/ }));
    expect(
      screen
        .getByRole('menuitem', { name: 'Analytics' })
        .closest<HTMLElement>('[style*="min-width"]')?.style.minWidth,
    ).toBe(tokens.comp.navigationMenu.panel.minWidth);
  });

  it('stacks the dropdown panel on the comp.navigationMenu.panel.zIndex layer', async () => {
    render(<NavigationMenu items={ITEMS} aria-label="Primary" />);
    await userEvent.click(screen.getByRole('button', { name: /Products/ }));
    expect(screen.getByRole('menu').style.zIndex).toBe(
      String(tokens.comp.navigationMenu.panel.zIndex),
    );
  });
});
