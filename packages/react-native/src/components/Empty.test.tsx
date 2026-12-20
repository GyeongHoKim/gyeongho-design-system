import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  cssColor,
  darkTheme,
  iconStrokes,
  lightTheme,
  renderWithTheme,
  textColorOf,
} from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { Empty } from './Empty.js';

describe('Empty', () => {
  it('renders the title', () => {
    renderWithTheme(<Empty title="No results" />);
    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('renders an icon, description and action', () => {
    renderWithTheme(
      <Empty icon="search" title="No results" description="Try another search" testID="empty">
        <Text>Retry</Text>
      </Empty>,
    );
    expect(screen.getByText('No results')).toBeInTheDocument();
    expect(screen.getByText('Try another search')).toBeInTheDocument();
    expect(screen.getByText('Retry')).toBeInTheDocument();
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('paints the icon, title and description in the empty-state tokens', () => {
      renderWithTheme(
        <Empty
          icon="search"
          title="Nothing here"
          description="Try another search"
          testID="empty"
        />,
        theme,
      );
      expect(new Set(iconStrokes('empty'))).toEqual(new Set([theme.colors.emptyIcon]));
      expect(textColorOf('Nothing here')).toBe(cssColor(theme.colors.emptyText));
      expect(textColorOf('Try another search')).toBe(cssColor(theme.colors.emptyTextMuted));
    });
  });
});
