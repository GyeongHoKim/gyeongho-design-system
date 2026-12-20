import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { cssColor, darkTheme, iconStrokes, lightTheme, renderWithTheme } from '../test-utils.js';
import { Pagination, paginationRange } from './Pagination.js';

describe('paginationRange', () => {
  it('lists every page when the count fits without an ellipsis', () => {
    expect(paginationRange(5, 3)).toEqual([1, 2, 3, 4, 5]);
    expect(paginationRange(7, 1)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('collapses large gaps to an ellipsis around the current page', () => {
    expect(paginationRange(10, 5)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  });

  it('fills a single-page gap with the page rather than an ellipsis', () => {
    expect(paginationRange(9, 4)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 9]);
  });

  it('returns an empty list for a non-positive count', () => {
    expect(paginationRange(0, 1)).toEqual([]);
  });
});

describe('Pagination', () => {
  const button = (name: string) => screen.getByRole('button', { name });

  it('exposes a navigation landmark with the label', () => {
    renderWithTheme(<Pagination count={5} page={2} />);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
  });

  // react-native-web drops accessibilityState.selected, so on the web the
  // current page shows only through its fill.
  it('fills the current page with the selected colour', () => {
    renderWithTheme(<Pagination count={5} page={3} />);
    const fill = (name: string) => getComputedStyle(button(name)).backgroundColor;
    expect(fill('Page 3')).toBe(cssColor(lightTheme.colors.paginationItemBgSelected));
    expect(fill('Page 2')).toBe(cssColor(lightTheme.colors.paginationItemBgDefault));
  });

  it('fires onPageChange with the chosen page', () => {
    const onPageChange = vi.fn();
    renderWithTheme(<Pagination count={5} page={1} onPageChange={onPageChange} />);
    fireEvent.click(button('Page 3'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('disables Previous on the first page', () => {
    const onPageChange = vi.fn();
    renderWithTheme(<Pagination count={5} page={1} onPageChange={onPageChange} />);
    expect(button('Previous page')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button('Previous page'));
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('disables Next on the last page', () => {
    renderWithTheme(<Pagination count={5} page={5} />);
    expect(button('Next page')).toHaveAttribute('aria-disabled', 'true');
  });

  it('moves to the following page on Next', () => {
    const onPageChange = vi.fn();
    renderWithTheme(<Pagination count={5} page={2} onPageChange={onPageChange} />);
    fireEvent.click(button('Next page'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('hides the ellipsis from screen readers', () => {
    renderWithTheme(<Pagination count={10} page={5} />);
    const ellipses = screen.getAllByText('…');
    expect(ellipses).toHaveLength(2);
    for (const ellipsis of ellipses) {
      expect(ellipsis.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('draws a disabled arrow in the disabled text colour and an enabled one in the default', () => {
      renderWithTheme(<Pagination count={5} page={1} />, theme);
      expect(new Set(iconStrokes(button('Previous page')))).toEqual(
        new Set([theme.colors.paginationItemTextDisabled]),
      );
      expect(new Set(iconStrokes(button('Next page')))).toEqual(
        new Set([theme.colors.paginationItemTextDefault]),
      );
    });
  });
});
