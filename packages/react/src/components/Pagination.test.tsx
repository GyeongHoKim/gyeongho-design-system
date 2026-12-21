import { paginationRange as corePaginationRange } from '@ghds/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination, paginationRange } from './Pagination.js';

describe('paginationRange', () => {
  it('is the @ghds/core helper', () => {
    expect(paginationRange).toBe(corePaginationRange);
  });
});

describe('Pagination', () => {
  it('exposes a navigation landmark and marks the current page', () => {
    render(<Pagination count={5} page={3} />);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page');
  });

  it('collapses distant pages to an ellipsis', () => {
    render(<Pagination count={10} page={5} />);
    expect(screen.getAllByRole('button', { name: /^Page / })).toHaveLength(5);
    for (const name of ['Page 1', 'Page 4', 'Page 5', 'Page 6', 'Page 10']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('disables Previous on the first page and Next on the last', () => {
    const { rerender } = render(<Pagination count={5} page={1} />);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
    rerender(<Pagination count={5} page={5} />);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('fires onPageChange with the chosen page', async () => {
    const onPageChange = vi.fn();
    render(<Pagination count={5} page={1} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('does not fire when clicking the current page', async () => {
    const onPageChange = vi.fn();
    render(<Pagination count={5} page={2} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(onPageChange).not.toHaveBeenCalled();
  });
});
