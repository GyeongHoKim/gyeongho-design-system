import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  cssColor,
  darkTheme,
  iconStrokes,
  lightTheme,
  renderWithTheme,
  textColorOf,
} from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { Sidebar, type SidebarSection } from './Sidebar.js';

const SECTIONS: SidebarSection[] = [
  {
    title: 'Main',
    items: [
      { value: 'home', label: 'Home', icon: 'home' },
      { value: 'search', label: 'Search', icon: 'search' },
    ],
  },
  {
    title: 'Account',
    items: [{ value: 'profile', label: 'Profile', icon: 'user', disabled: true }],
  },
];

describe('Sidebar', () => {
  it('renders sections, titles and items', () => {
    renderWithTheme(<Sidebar sections={SECTIONS} accessibilityLabel="Nav" testID="sb" />);
    expect(screen.getByText('Main')).toBeInTheDocument();
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Account')).toBeInTheDocument();
    expect(screen.getByText('Profile')).toBeInTheDocument();
  });

  it('marks the active item and fires onSelect', () => {
    const onSelect = vi.fn();
    renderWithTheme(
      <Sidebar sections={SECTIONS} activeValue="home" onSelect={onSelect} testID="sb" />,
    );
    expect(screen.getByTestId('sb-home')).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByTestId('sb-search'));
    expect(onSelect).toHaveBeenCalledWith('search');
  });

  it('does not select a disabled item', () => {
    const onSelect = vi.fn();
    renderWithTheme(<Sidebar sections={SECTIONS} onSelect={onSelect} testID="sb" />);
    fireEvent.click(screen.getByTestId('sb-profile'));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('renders a header and footer', () => {
    renderWithTheme(
      <Sidebar
        sections={SECTIONS}
        header={<Text>Logo</Text>}
        footer={<Text>v2.0</Text>}
        testID="sb"
      />,
    );
    expect(screen.getByText('Logo')).toBeInTheDocument();
    expect(screen.getByText('v2.0')).toBeInTheDocument();
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('paints active, idle and disabled items in their text tokens', () => {
      renderWithTheme(<Sidebar sections={SECTIONS} activeValue="home" testID="sb" />, theme);
      expect(textColorOf('Home')).toBe(cssColor(theme.colors.sidebarItemActiveText));
      expect(textColorOf('Search')).toBe(cssColor(theme.colors.sidebarText));
      expect(textColorOf('Profile')).toBe(cssColor(theme.colors.textDisabled));
    });

    it('draws each item icon in its label colour', () => {
      renderWithTheme(<Sidebar sections={SECTIONS} activeValue="home" testID="sb" />, theme);
      expect(new Set(iconStrokes('sb-home'))).toEqual(
        new Set([theme.colors.sidebarItemActiveText]),
      );
      expect(new Set(iconStrokes('sb-search'))).toEqual(new Set([theme.colors.sidebarText]));
      expect(new Set(iconStrokes('sb-profile'))).toEqual(new Set([theme.colors.textDisabled]));
    });

    it('fills the active item with the active token', () => {
      renderWithTheme(<Sidebar sections={SECTIONS} activeValue="home" testID="sb" />, theme);
      expect(screen.getByTestId('sb-home').style.backgroundColor).toBe(
        cssColor(theme.colors.sidebarItemActive),
      );
    });
  });

  it('is the theme sidebarWidth wide by default', () => {
    renderWithTheme(<Sidebar sections={SECTIONS} testID="sb" />);
    expect(screen.getByTestId('sb').style.width).toBe(`${lightTheme.sidebarWidth}px`);
  });

  it('takes a numeric width, or fills its parent with stretch', () => {
    const { unmount } = renderWithTheme(<Sidebar sections={SECTIONS} width={200} testID="sb" />);
    expect(screen.getByTestId('sb').style.width).toBe('200px');
    unmount();
    renderWithTheme(<Sidebar sections={SECTIONS} width="stretch" testID="sb" />);
    expect(screen.getByTestId('sb').style.width).toBe('');
  });
});
