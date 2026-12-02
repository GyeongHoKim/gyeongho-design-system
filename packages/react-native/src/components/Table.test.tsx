import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Table, type TableColumn, type TableRow } from './Table.js';

const COLUMNS: TableColumn[] = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role' },
];
const ROWS: TableRow[] = [
  { id: '1', name: 'Ada', role: 'Engineer' },
  { id: '2', name: 'Grace', role: 'Admiral' },
];

describe('Table', () => {
  it('renders headers and cells', () => {
    renderWithTheme(<Table columns={COLUMNS} rows={ROWS} caption="Team" testID="t" />);
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Ada')).toBeInTheDocument();
    expect(screen.getByText('Admiral')).toBeInTheDocument();
  });

  it('emits sort intent when a sortable header is pressed', () => {
    const onSortChange = vi.fn();
    renderWithTheme(<Table columns={COLUMNS} rows={ROWS} onSortChange={onSortChange} />);
    fireEvent.click(screen.getByText('Name'));
    expect(onSortChange).toHaveBeenCalledWith({ key: 'name', direction: 'asc' });
  });

  it('emits selection intent when a row checkbox is pressed', () => {
    const onSelectionChange = vi.fn();
    renderWithTheme(
      <Table
        columns={COLUMNS}
        rows={ROWS}
        selectedIds={[]}
        onSelectionChange={onSelectionChange}
      />,
    );
    fireEvent.click(screen.getByLabelText('Select row 1'));
    expect(onSelectionChange).toHaveBeenCalledWith(['1']);
  });

  it('exposes each selection checkbox state inside a cell (GHD-106)', () => {
    renderWithTheme(
      <Table columns={COLUMNS} rows={ROWS} selectedIds={['1']} onSelectionChange={() => {}} />,
    );
    const all = screen.getByLabelText('Select all rows');
    const row1 = screen.getByLabelText('Select row 1');
    const row2 = screen.getByLabelText('Select row 2');
    expect(all).toHaveAttribute('aria-checked', 'mixed');
    expect(row1).toHaveAttribute('aria-checked', 'true');
    expect(row2).toHaveAttribute('aria-checked', 'false');
    // A row may only own cells: the checkbox's parent is a header/body cell.
    expect(all.parentElement).toHaveAttribute('role', 'columnheader');
    expect(row1.parentElement).toHaveAttribute('role', 'cell');
  });
});
