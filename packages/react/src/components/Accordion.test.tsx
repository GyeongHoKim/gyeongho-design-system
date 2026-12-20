import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Accordion, type AccordionItem } from './Accordion.js';

const ITEMS: AccordionItem[] = [
  { value: 'a', label: 'Section A', content: <p>Body A</p> },
  { value: 'b', label: 'Section B', content: <p>Body B</p> },
  { value: 'c', label: 'Section C', content: <p>Body C</p> },
];

describe('Accordion', () => {
  it('renders collapsed headers with aria-expanded=false by default', () => {
    render(<Accordion items={ITEMS} />);
    expect(screen.getByRole('button', { name: 'Section A' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByText('Body A')).toBeNull();
  });

  it('expands a section on click', async () => {
    render(<Accordion items={ITEMS} />);
    await userEvent.click(screen.getByRole('button', { name: 'Section A' }));
    expect(screen.getByRole('button', { name: 'Section A' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByText('Body A')).toBeInTheDocument();
  });

  it('keeps at most one section open in single mode', async () => {
    render(<Accordion items={ITEMS} type="single" defaultValue={['a']} />);
    expect(screen.getByText('Body A')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Section B' }));
    expect(screen.getByText('Body B')).toBeInTheDocument();
    expect(screen.queryByText('Body A')).toBeNull();
  });

  it('allows several open in multiple mode', async () => {
    render(<Accordion items={ITEMS} type="multiple" defaultValue={['a']} />);
    await userEvent.click(screen.getByRole('button', { name: 'Section B' }));
    expect(screen.getByText('Body A')).toBeInTheDocument();
    expect(screen.getByText('Body B')).toBeInTheDocument();
  });

  it('moves focus between headers with arrow keys', async () => {
    render(<Accordion items={ITEMS} />);
    const first = screen.getByRole('button', { name: 'Section A' });
    act(() => first.focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Section B' })).toHaveFocus();
  });

  it('keeps a controlled value and reports the requested one', async () => {
    const onValueChange = vi.fn();
    render(<Accordion items={ITEMS} value={['a']} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Section B' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['b']);
    expect(screen.getByRole('button', { name: 'Section A' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Section B' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('closes an open section when its header is clicked again', async () => {
    const onValueChange = vi.fn();
    render(<Accordion items={ITEMS} defaultValue={['a']} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Section A' }));
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByText('Body A')).toBeNull();
  });

  it('closes only the clicked section in multiple mode', async () => {
    const onValueChange = vi.fn();
    render(
      <Accordion
        items={ITEMS}
        type="multiple"
        defaultValue={['a', 'b']}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Section A' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['b']);
    expect(screen.getByText('Body B')).toBeInTheDocument();
  });

  it('jumps to the first and last enabled header with Home and End', async () => {
    const items: AccordionItem[] = [
      { value: 'a', label: 'Section A', content: <p>Body A</p>, disabled: true },
      { value: 'b', label: 'Section B', content: <p>Body B</p> },
      { value: 'c', label: 'Section C', content: <p>Body C</p> },
      { value: 'd', label: 'Section D', content: <p>Body D</p>, disabled: true },
    ];
    render(<Accordion items={items} />);
    act(() => screen.getByRole('button', { name: 'Section B' }).focus());
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('button', { name: 'Section C' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('button', { name: 'Section B' })).toHaveFocus();
  });

  it('skips disabled headers with the arrow keys and wraps around', async () => {
    const items: AccordionItem[] = [
      { value: 'a', label: 'Section A', content: <p>Body A</p> },
      { value: 'b', label: 'Section B', content: <p>Body B</p>, disabled: true },
      { value: 'c', label: 'Section C', content: <p>Body C</p> },
    ];
    render(<Accordion items={items} />);
    act(() => screen.getByRole('button', { name: 'Section A' }).focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Section C' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Section A' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('button', { name: 'Section C' })).toHaveFocus();
  });
});
