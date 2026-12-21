import { paginationRange as corePaginationRange } from '@ghds/core';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { cssColor, darkTheme, iconStrokes, lightTheme, renderWithTheme } from '../test-utils.js';
import { Pagination, paginationRange } from './Pagination.js';

describe('paginationRange', () => {
  it('is the @ghds/core helper', () => {
    expect(paginationRange).toBe(corePaginationRange);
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

  it('collapses distant pages to an ellipsis', () => {
    renderWithTheme(<Pagination count={10} page={5} />);
    expect(screen.getAllByRole('button', { name: /^Page / })).toHaveLength(5);
    for (const name of ['Page 1', 'Page 4', 'Page 5', 'Page 6', 'Page 10']) {
      expect(button(name)).toBeInTheDocument();
    }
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
