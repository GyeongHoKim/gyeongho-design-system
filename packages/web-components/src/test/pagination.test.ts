import { paginationRange as corePaginationRange } from '@ghds/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhPagination, paginationRange } from '../components/pagination.js';
import type { GhPaginationItem } from '../components/pagination-item.js';
import { cleanup, eventDetails, mount } from './fixture.js';

async function mountPagination(count: number, page: number): Promise<GhPagination> {
  const el = await mount(new GhPagination());
  el.count = count;
  el.page = page;
  await el.updateComplete;
  return el;
}

/** The native button of the pagination item labelled `label`, the element a user presses. */
async function control(el: GhPagination, label: string): Promise<HTMLButtonElement> {
  const item = el.shadowRoot?.querySelector<GhPaginationItem>(
    `gh-pagination-item[label="${label}"]`,
  );
  await item?.updateComplete;
  const button = item?.shadowRoot?.querySelector('button');
  if (!button) {
    throw new Error(`gh-pagination has no "${label}" control`);
  }
  return button;
}

/** The `page-change` details dispatched while clicking the `label` control. */
async function pagesAfterClicking(el: GhPagination, label: string): Promise<number[]> {
  const handler = vi.fn();
  el.addEventListener('page-change', handler);
  (await control(el, label)).click();
  el.removeEventListener('page-change', handler);
  return eventDetails<number>(handler);
}

describe('paginationRange', () => {
  it('is the @ghds/core helper', () => {
    expect(paginationRange).toBe(corePaginationRange);
  });
});

describe('gh-pagination', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-pagination')).toBe(GhPagination);
  });

  it('renders prev, page items, and next as a nav landmark', async () => {
    const el = await mountPagination(5, 2);
    expect(el.shadowRoot?.querySelector('nav')?.getAttribute('aria-label')).toBe('Pagination');
    const labels = [...(el.shadowRoot?.querySelectorAll('gh-pagination-item') ?? [])].map((item) =>
      item.getAttribute('label'),
    );
    expect(labels).toEqual([
      'Previous page',
      'Page 1',
      'Page 2',
      'Page 3',
      'Page 4',
      'Page 5',
      'Next page',
    ]);
  });

  it('collapses distant pages to an ellipsis', async () => {
    const el = await mountPagination(10, 5);
    const labels = [...(el.shadowRoot?.querySelectorAll('gh-pagination-item') ?? [])].map((item) =>
      item.getAttribute('label'),
    );
    expect(labels).toEqual([
      'Previous page',
      'Page 1',
      'Page 4',
      'Page 5',
      'Page 6',
      'Page 10',
      'Next page',
    ]);
  });

  it('marks only the current page with aria-current="page"', async () => {
    const el = await mountPagination(5, 3);
    expect((await control(el, 'Page 3')).getAttribute('aria-current')).toBe('page');
    expect((await control(el, 'Page 2')).hasAttribute('aria-current')).toBe(false);
  });

  it('dispatches page-change with the chosen page', async () => {
    const el = await mountPagination(5, 1);
    expect(await pagesAfterClicking(el, 'Page 3')).toEqual([3]);
  });

  it('does not dispatch page-change for the current page', async () => {
    const el = await mountPagination(5, 3);
    expect(await pagesAfterClicking(el, 'Page 3')).toEqual([]);
  });

  it('moves one page back and forward with Previous and Next', async () => {
    const el = await mountPagination(5, 3);
    expect(await pagesAfterClicking(el, 'Previous page')).toEqual([2]);
    expect(await pagesAfterClicking(el, 'Next page')).toEqual([4]);
  });

  it('disables Previous on the first page and Next on the last', async () => {
    const first = await mountPagination(5, 1);
    expect((await control(first, 'Previous page')).disabled).toBe(true);
    expect((await control(first, 'Next page')).disabled).toBe(false);
    expect(await pagesAfterClicking(first, 'Previous page')).toEqual([]);

    const last = await mountPagination(5, 5);
    expect((await control(last, 'Previous page')).disabled).toBe(false);
    expect((await control(last, 'Next page')).disabled).toBe(true);
    expect(await pagesAfterClicking(last, 'Next page')).toEqual([]);
  });
});
