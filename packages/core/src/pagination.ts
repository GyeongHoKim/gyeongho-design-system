/** One entry in {@link paginationRange}: a page number or a gap of hidden pages. */
export type PaginationItem = number | 'ellipsis';

/**
 * The pages a pager shows. It keeps the first and last page and `siblingCount`
 * pages on each side of the current one, and collapses each larger gap to one
 * `'ellipsis'`. A gap of exactly one page shows that page, since an ellipsis
 * would take the same room.
 */
export function paginationRange(count: number, page: number, siblingCount = 1): PaginationItem[] {
  if (count < 1) {
    return [];
  }
  // First, last, current, its siblings and two ellipses: below that size an
  // ellipsis saves no room, so every page is listed.
  const threshold = 2 * siblingCount + 5;
  if (count <= threshold) {
    return Array.from({ length: count }, (_, i) => i + 1);
  }
  const clamped = Math.min(Math.max(page, 1), count);
  const pages = new Set<number>([1, count]);
  for (let p = clamped - siblingCount; p <= clamped + siblingCount; p++) {
    if (p >= 1 && p <= count) {
      pages.add(p);
    }
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result: PaginationItem[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev === 2) {
      result.push(prev + 1);
    } else if (p - prev > 2) {
      result.push('ellipsis');
    }
    result.push(p);
    prev = p;
  }
  return result;
}
