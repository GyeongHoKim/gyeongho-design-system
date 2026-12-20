import { html } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GhCheckbox } from '../components/checkbox.js';
import { GhTable, type GhTableColumn } from '../components/table.js';
import { cleanup, eventDetails, mount } from './fixture.js';

const COLUMNS = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role' },
];
const ROWS = [
  { id: '1', name: 'Ada', role: 'Engineer' },
  { id: '2', name: 'Grace', role: 'Admiral' },
];

async function mountTable(props: Partial<GhTable> = {}): Promise<GhTable> {
  const el = await mount(new GhTable());
  el.columns = COLUMNS;
  el.rows = ROWS;
  Object.assign(el, props);
  await el.updateComplete;
  return el;
}

function checkbox(el: GhTable, label: string): GhCheckbox {
  const box = el.shadowRoot?.querySelector<GhCheckbox>(`gh-checkbox[aria-label="${label}"]`);
  if (!box) {
    throw new Error(`gh-table has no "${label}" checkbox`);
  }
  return box;
}

/** Click the native input inside a gh-checkbox, as a user would. */
async function toggle(box: GhCheckbox): Promise<void> {
  await box.updateComplete;
  box.shadowRoot?.querySelector('input')?.click();
}

/** The `selection-change` details a click on the `label` checkbox produces. */
async function selectionAfterToggle(selectedIds: string[], label: string): Promise<string[][]> {
  const el = await mountTable({ selectedIds });
  const handler = vi.fn();
  el.addEventListener('selection-change', handler);
  await toggle(checkbox(el, label));
  return eventDetails<string[]>(handler);
}

describe('gh-table', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-table')).toBe(GhTable);
  });

  it('renders headers and cells', async () => {
    const el = await mountTable();
    const headers = [...(el.shadowRoot?.querySelectorAll('th') ?? [])].map((h) =>
      h.textContent?.trim(),
    );
    expect(headers.join(' ')).toContain('Name');
    expect(el.shadowRoot?.querySelector('tbody')?.textContent).toContain('Ada');
  });

  it('marks a sortable header and dispatches sort-change', async () => {
    const el = await mountTable();
    const handler = vi.fn();
    el.addEventListener('sort-change', handler);
    const nameTh = el.shadowRoot?.querySelector('th[aria-sort]');
    expect(nameTh?.getAttribute('aria-sort')).toBe('none');
    nameTh?.querySelector('button')?.click();
    expect(eventDetails(handler)[0]).toEqual({
      key: 'name',
      direction: 'asc',
    });
  });

  it('reflects the current sort direction', async () => {
    const el = await mountTable({ sort: { key: 'name', direction: 'desc' } });
    expect(el.shadowRoot?.querySelector('th[aria-sort]')?.getAttribute('aria-sort')).toBe(
      'descending',
    );
  });

  it('gives aria-sort only to sortable columns', async () => {
    const el = await mountTable({ sort: { key: 'name', direction: 'asc' } });
    const headers = [...(el.shadowRoot?.querySelectorAll('thead th') ?? [])];
    expect(headers.map((h) => h.getAttribute('aria-sort'))).toEqual(['ascending', null]);
  });

  it('aligns a column header and its cells the same way', async () => {
    const columns: GhTableColumn[] = [
      { key: 'name', header: 'Name' },
      { key: 'role', header: 'Role', align: 'right' },
    ];
    const el = await mountTable({ columns });
    const alignOf = (cell: Element | null | undefined) =>
      cell ? getComputedStyle(cell).textAlign : undefined;
    const root = el.shadowRoot;
    expect(alignOf(root?.querySelector('thead th:nth-child(1)'))).toBe('left');
    expect(alignOf(root?.querySelector('thead th:nth-child(2)'))).toBe('right');
    expect(alignOf(root?.querySelector('tbody tr td:nth-child(2)'))).toBe('right');
  });

  it('toggles the sort direction when the sorted column is clicked again', async () => {
    const el = await mountTable({ sort: { key: 'name', direction: 'asc' } });
    const handler = vi.fn();
    el.addEventListener('sort-change', handler);
    el.shadowRoot?.querySelector<HTMLButtonElement>('th[aria-sort] button')?.click();
    expect(eventDetails(handler)).toEqual([{ key: 'name', direction: 'desc' }]);
  });

  it('shows no selection checkboxes without selectedIds', async () => {
    const el = await mountTable();
    expect(el.shadowRoot?.querySelector('gh-checkbox')).toBeNull();
  });

  it('adds a row to the selection when its checkbox is checked', async () => {
    expect(await selectionAfterToggle([], 'Select row 1')).toEqual([['1']]);
  });

  it('removes a row from the selection when its checkbox is unchecked', async () => {
    expect(await selectionAfterToggle(['1'], 'Select row 1')).toEqual([[]]);
  });

  it('marks the select-all checkbox indeterminate when only some rows are selected', async () => {
    const el = await mountTable({ selectedIds: ['1'] });
    const all = checkbox(el, 'Select all rows');
    expect(all.indeterminate).toBe(true);
    expect(all.checked).toBe(false);
    expect(checkbox(el, 'Select row 1').checked).toBe(true);
    expect(checkbox(el, 'Select row 2').checked).toBe(false);
  });

  it('selects every row from select-all, and clears them once all are selected', async () => {
    expect(await selectionAfterToggle(['1'], 'Select all rows')).toEqual([['1', '2']]);
    expect(await selectionAfterToggle(['1', '2'], 'Select all rows')).toEqual([[]]);
  });

  it('renders a column through its render function', async () => {
    const render = vi.fn(
      (value: string | number, row: { id: string }) =>
        html`<code data-row=${row.id}>${value}</code>`,
    );
    const columns: GhTableColumn[] = [{ key: 'name', header: 'Name', render }, ...COLUMNS.slice(1)];
    const el = await mountTable({ columns });
    const cells = el.shadowRoot?.querySelectorAll('tbody tr:first-child td');
    const code = cells?.[0]?.querySelector('code');
    expect(code?.textContent).toBe('Ada');
    expect(code?.dataset.row).toBe('1');
    expect(render).toHaveBeenCalledWith('Ada', ROWS[0]);
    expect(render).toHaveBeenCalledWith('Grace', ROWS[1]);
    // Columns without `render` still show the raw value.
    expect(cells?.[1]?.querySelector('code')).toBeNull();
    expect(cells?.[1]?.textContent?.trim()).toBe('Engineer');
  });

  it('renders raw primitive values when no column has render', async () => {
    const el = await mountTable();
    const cells = [...(el.shadowRoot?.querySelectorAll('tbody tr:first-child td') ?? [])];
    expect(cells.map((c) => c.textContent?.trim())).toEqual(['Ada', 'Engineer']);
    expect(el.shadowRoot?.querySelector('tbody code')).toBeNull();
  });
});
