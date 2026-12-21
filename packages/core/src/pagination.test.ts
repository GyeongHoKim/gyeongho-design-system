import { describe, expect, it } from 'vitest';
import { paginationRange } from './pagination.js';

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

  it('keeps siblingCount pages on each side of the current page', () => {
    expect(paginationRange(20, 10, 2)).toEqual([1, 'ellipsis', 8, 9, 10, 11, 12, 'ellipsis', 20]);
    expect(paginationRange(9, 5, 2)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('treats a page outside the range as the nearest end', () => {
    expect(paginationRange(10, 0)).toEqual([1, 2, 'ellipsis', 10]);
    expect(paginationRange(10, 99)).toEqual([1, 'ellipsis', 9, 10]);
  });

  it('returns an empty list for a non-positive count', () => {
    expect(paginationRange(0, 1)).toEqual([]);
    expect(paginationRange(-3, 1)).toEqual([]);
  });
});
