import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { Sidebar, type SidebarSection } from './Sidebar.js';

const SECTIONS: SidebarSection[] = [
  {
    heading: 'Main',
    items: [
      { value: 'home', label: 'Home', icon: 'home' },
      { value: 'search', label: 'Search', icon: 'search' },
    ],
  },
  {
    heading: 'Account',
    items: [{ value: 'profile', label: 'Profile', icon: 'user' }],
  },
];

describe('Sidebar', () => {
  it('renders a labelled nav with items', () => {
    render(<Sidebar sections={SECTIONS} aria-label="Primary" />);
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
  });

  it('marks the active item with aria-current', () => {
    render(<Sidebar sections={SECTIONS} activeValue="search" />);
    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('fires onSelect when an item is clicked', async () => {
    const onSelect = vi.fn();
    render(<Sidebar sections={SECTIONS} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: 'Profile' }));
    expect(onSelect).toHaveBeenCalledWith('profile');
  });

  it('paints a disabled item with the disabled text colour, even when it is active', () => {
    const sections: SidebarSection[] = [
      {
        items: [
          { value: 'home', label: 'Home', disabled: true },
          { value: 'search', label: 'Search', disabled: true },
          { value: 'profile', label: 'Profile' },
        ],
      },
    ];
    render(<Sidebar sections={sections} activeValue="search" />);
    for (const name of ['Home', 'Search']) {
      const item = screen.getByRole('button', { name });
      expect(item.style.color).toBe(cssVars.sys.color.text.disabled);
      expect(item.style.opacity).toBe('');
    }
    expect(screen.getByRole('button', { name: 'Profile' }).style.color).toBe(
      cssVars.comp.sidebar.text,
    );
  });

  it('toggles collapsed state (uncontrolled)', async () => {
    render(<Sidebar sections={SECTIONS} aria-label="Primary" />);
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(nav).toHaveAttribute('data-collapsed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(nav).toHaveAttribute('data-collapsed', 'true');
  });

  it('respects the controlled collapsed prop', () => {
    render(<Sidebar sections={SECTIONS} collapsed aria-label="Primary" />);
    expect(screen.getByRole('navigation', { name: 'Primary' })).toHaveAttribute(
      'data-collapsed',
      'true',
    );
    // Collapsed items expose their label via aria-label instead of visible text.
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
  });

  it('is comp.sidebar.width wide, and comp.sidebar.rail wide once collapsed', async () => {
    render(<Sidebar sections={SECTIONS} aria-label="Primary" />);
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(nav.style.width).toBe(tokens.comp.sidebar.width);
    await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(nav.style.width).toBe(tokens.comp.sidebar.rail);
  });
});
