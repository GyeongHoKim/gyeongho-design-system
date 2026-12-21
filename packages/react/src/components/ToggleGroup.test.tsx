import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToggleGroup, type ToggleGroupItem } from './ToggleGroup.js';

const ITEMS: ToggleGroupItem[] = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
];

describe('ToggleGroup', () => {
  it('renders a labelled group of toggles', () => {
    render(<ToggleGroup type="single" items={ITEMS} aria-label="Alignment" />);
    expect(screen.getByRole('group', { name: 'Alignment' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('wraps horizontal groups and keeps vertical groups in one column', () => {
    const { rerender } = render(<ToggleGroup type="single" items={ITEMS} aria-label="Alignment" />);
    expect(screen.getByRole('group')).toHaveStyle({ flexWrap: 'wrap' });
    rerender(
      <ToggleGroup type="single" items={ITEMS} aria-label="Alignment" orientation="vertical" />,
    );
    expect(screen.getByRole('group')).toHaveStyle({ flexWrap: 'nowrap' });
  });

  it('single mode selects one value at a time', async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        type="single"
        items={ITEMS}
        aria-label="Alignment"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Left' }));
    expect(onValueChange).toHaveBeenLastCalledWith('left');
    expect(screen.getByRole('button', { name: 'Left' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Center' }));
    expect(onValueChange).toHaveBeenLastCalledWith('center');
  });

  it('multiple mode accumulates values', async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        type="multiple"
        items={ITEMS}
        aria-label="Formatting"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Left' }));
    await userEvent.click(screen.getByRole('button', { name: 'Right' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['left', 'right']);
  });

  it('uses roving tabindex and moves focus with arrow keys', async () => {
    render(<ToggleGroup type="single" items={ITEMS} aria-label="Alignment" />);
    const [left, center] = screen.getAllByRole('button');
    expect(left).toHaveAttribute('tabindex', '0');
    expect(center).toHaveAttribute('tabindex', '-1');
    act(() => left?.focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(center).toHaveFocus();
  });

  it('keeps a controlled value and reports the requested one', async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        type="single"
        items={ITEMS}
        aria-label="Alignment"
        value="left"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Center' }));
    expect(onValueChange).toHaveBeenLastCalledWith('center');
    expect(screen.getByRole('button', { name: 'Left' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Center' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps controlled values in multiple mode', async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        type="multiple"
        items={ITEMS}
        aria-label="Formatting"
        value={['left']}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Right' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['left', 'right']);
    expect(screen.getByRole('button', { name: 'Right' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('clears the value when the pressed toggle is clicked again', async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        type="single"
        items={ITEMS}
        aria-label="Alignment"
        defaultValue="left"
        onValueChange={onValueChange}
      />,
    );
    const left = screen.getByRole('button', { name: 'Left' });
    await userEvent.click(left);
    expect(onValueChange).toHaveBeenLastCalledWith('');
    expect(left).toHaveAttribute('aria-pressed', 'false');
  });

  it('removes a value in multiple mode when its toggle is clicked again', async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup
        type="multiple"
        items={ITEMS}
        aria-label="Formatting"
        defaultValue={['left', 'right']}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Left' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['right']);
  });

  it('jumps to the first and last enabled toggle with Home and End', async () => {
    const items: ToggleGroupItem[] = [
      { value: 'left', label: 'Left', disabled: true },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
      { value: 'justify', label: 'Justify', disabled: true },
    ];
    render(<ToggleGroup type="single" items={items} aria-label="Alignment" />);
    act(() => screen.getByRole('button', { name: 'Center' }).focus());
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('button', { name: 'Right' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('button', { name: 'Center' })).toHaveFocus();
  });

  it('skips disabled toggles with the arrow keys and wraps around', async () => {
    const items: ToggleGroupItem[] = [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center', disabled: true },
      { value: 'right', label: 'Right' },
    ];
    render(<ToggleGroup type="single" items={items} aria-label="Alignment" />);
    act(() => screen.getByRole('button', { name: 'Left' }).focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Right' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Left' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('button', { name: 'Right' })).toHaveFocus();
  });

  it('moves focus with ArrowUp and ArrowDown when vertical', async () => {
    render(
      <ToggleGroup type="single" items={ITEMS} aria-label="Alignment" orientation="vertical" />,
    );
    const [left, center] = screen.getAllByRole('button');
    act(() => left?.focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(left).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(center).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(left).toHaveFocus();
  });
});
