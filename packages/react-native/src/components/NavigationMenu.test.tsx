import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  cssColor,
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  floatingPanelOf,
  lightTheme,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
  setPlatformOS,
  stubWindowRect,
  textColorOf,
} from '../test-utils.js';
import { NavigationMenu, type NavigationMenuItem } from './NavigationMenu.js';

const ITEMS: NavigationMenuItem[] = [
  {
    value: 'products',
    label: 'Products',
    links: [
      { value: 'analytics', label: 'Analytics' },
      { value: 'crm', label: 'CRM' },
    ],
  },
  { value: 'pricing', label: 'Pricing' },
  { value: 'docs', label: 'Docs' },
];

describe('NavigationMenu', () => {
  it('renders the top-level entries', () => {
    renderWithTheme(<NavigationMenu items={ITEMS} accessibilityLabel="Main" testID="nm" />);
    expect(screen.getByText('Products')).toBeInTheDocument();
    expect(screen.getByText('Pricing')).toBeInTheDocument();
  });

  it('selects a leaf entry immediately', () => {
    const onSelect = vi.fn();
    renderWithTheme(<NavigationMenu items={ITEMS} onSelect={onSelect} testID="nm" />);
    fireEvent.click(screen.getByTestId('nm-pricing'));
    expect(onSelect).toHaveBeenCalledWith('pricing');
  });

  it('opens a panel for an entry with links and selects a link', () => {
    const onSelect = vi.fn();
    renderWithTheme(<NavigationMenu items={ITEMS} onSelect={onSelect} testID="nm" />);
    expect(screen.queryByText('Analytics')).toBeNull();
    fireEvent.click(screen.getByTestId('nm-products'));
    expect(screen.getByText('Analytics')).toBeInTheDocument();
    fireEvent.click(screen.getByText('CRM'));
    expect(onSelect).toHaveBeenCalledWith('crm');
  });

  it('places the panel below the entry that opened it', async () => {
    const items: NavigationMenuItem[] = [
      ...ITEMS,
      { value: 'company', label: 'Company', links: [{ value: 'about', label: 'About' }] },
    ];
    renderWithTheme(<NavigationMenu items={items} testID="nm" />);
    stubWindowRect(screen.getByTestId('nm-products'), { x: 8, y: 40, width: 90, height: 30 });
    stubWindowRect(screen.getByTestId('nm-company'), { x: 220, y: 40, width: 90, height: 30 });
    fireEvent.click(screen.getByTestId('nm-company'));
    await waitFor(() => {
      const panel = getComputedStyle(floatingPanelOf(screen.getByRole('menu')));
      expect(panel.top).toBe(`${40 + 30 + lightTheme.spacing.xs}px`);
      expect(panel.left).toBe('220px');
      expect(panel.minWidth).toBe(`${lightTheme.overlayMinWidths.navigationMenu}px`);
    });
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('paints the current page in the active text colour', () => {
      renderWithTheme(<NavigationMenu items={ITEMS} value="pricing" testID="nm" />, theme);
      expect(screen.getByRole('link', { name: 'Pricing' })).toHaveAttribute('aria-current', 'page');
      expect(textColorOf('Pricing')).toBe(cssColor(theme.colors.navigationMenuTextActive));
      expect(textColorOf('Docs')).toBe(cssColor(theme.colors.navigationMenuTextDefault));
    });
  });
});

describe('NavigationMenu overlay on the web (GHD-117)', () => {
  const openPanel = () => {
    renderWithTheme(<NavigationMenu items={ITEMS} testID="nm" />);
    fireEvent.click(screen.getByTestId('nm-products'));
  };

  it('names the overlay dialog after the open entry', () => {
    openPanel();
    expectNamedOverlay('Products');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes
  // no focus. A menu holds only its items, so the button is outside it.
  it('has a Close button in the panel, outside the menu (GHD-120)', async () => {
    openPanel();
    const close = await panelCloseButton('Close');
    expect(screen.getByRole('menu')).not.toContainElement(close);
    fireEvent.click(close);
    await waitFor(() => expect(modalOverlay()).toBeNull());
  });

  it('keeps the scrim out of focus', () => {
    openPanel();
    expectScrimOutOfFocus(screen.getByTestId('nm-scrim'));
  });

  it('removes the overlay as soon as it closes', () => {
    openPanel();
    fireEvent.click(screen.getByTestId('nm-scrim'));
    expect(modalOverlay()).toBeNull();
  });
});

// React and Web Components render a `<nav>` of entries: a button that opens a
// panel, or a link. A `menubar` may hold only menu items, and `aria-selected`
// is not allowed on a menu item, link or button (GHD-125).
describe('NavigationMenu roles (GHD-125)', () => {
  it('is a named navigation landmark with a list of entries, not a menubar', () => {
    renderWithTheme(<NavigationMenu items={ITEMS} accessibilityLabel="Main" testID="nm" />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(screen.queryByRole('menubar')).toBeNull();
    const list = screen.getByRole('list');
    expect(nav).toContainElement(list);
    expect(screen.getAllByRole('listitem')).toHaveLength(ITEMS.length);
  });

  it('makes an entry with links a button that opens a menu', () => {
    renderWithTheme(<NavigationMenu items={ITEMS} testID="nm" />);
    const products = screen.getByRole('button', { name: 'Products' });
    expect(products).toHaveAttribute('aria-haspopup', 'menu');
    expect(products).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(products);
    expect(products).toHaveAttribute('aria-expanded', 'true');
  });

  it('makes a leaf entry a link, marked as the current page when active', () => {
    renderWithTheme(<NavigationMenu items={ITEMS} value="pricing" testID="nm" />);
    const pricing = screen.getByRole('link', { name: 'Pricing' });
    expect(pricing).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Products' })).not.toHaveAttribute('aria-current');
  });

  it('marks the current link in the open panel without aria-selected', () => {
    renderWithTheme(<NavigationMenu items={ITEMS} value="crm" testID="nm" />);
    fireEvent.click(screen.getByRole('button', { name: 'Products' }));
    expect(screen.getByRole('menuitem', { name: 'CRM' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('menuitem', { name: 'Analytics' })).not.toHaveAttribute('aria-current');
    expect(document.querySelector('[aria-selected]')).toBeNull();
  });

  // react-native-web leaves Enter on a `role="link"` to the browser, which
  // follows an `href`; these links have none, only `onSelect`.
  it('selects a leaf link with Enter', () => {
    const onSelect = vi.fn();
    renderWithTheme(<NavigationMenu items={ITEMS} onSelect={onSelect} testID="nm" />);
    const pricing = screen.getByRole('link', { name: 'Pricing' });
    pricing.focus();
    fireEvent.keyDown(pricing, { key: 'Enter' });
    fireEvent.keyUp(pricing, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('pricing');
  });

  it('uses no aria-selected on the bar', () => {
    renderWithTheme(<NavigationMenu items={ITEMS} value="pricing" testID="nm" />);
    expect(document.querySelector('[aria-selected]')).toBeNull();
  });

  describe('on iOS and Android', () => {
    // Native screen readers have no "current page"; they announce "selected".
    it.each(['ios', 'android'] as const)('marks the active entry as selected on %s', (os) => {
      setPlatformOS(os);
      renderWithTheme(<NavigationMenu items={ITEMS} value="pricing" testID="nm" />);
      expect(screen.getByRole('link', { name: 'Pricing' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      // Explicitly false, so TalkBack announces "unselected" when it changes.
      expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute('aria-selected', 'false');
    });
  });
});
