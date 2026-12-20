import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { NativeSelect } from './NativeSelect.js';

const ITEMS = [
  { label: 'Red', value: 'red' },
  { label: 'Green', value: 'green' },
  { label: 'Blue', value: 'blue' },
];

describe('NativeSelect', () => {
  it('renders an option per item', () => {
    renderWithTheme(<NativeSelect items={ITEMS} testID="colour" />);
    const select = screen.getByTestId('colour');
    expect(select).toBeInTheDocument();
    expect(screen.getByText('Red')).toBeInTheDocument();
    expect(screen.getByText('Green')).toBeInTheDocument();
    expect(screen.getByText('Blue')).toBeInTheDocument();
  });

  it('renders a leading placeholder option', () => {
    renderWithTheme(<NativeSelect items={ITEMS} placeholder="Choose a colour" testID="colour" />);
    expect(screen.getByText('Choose a colour')).toBeInTheDocument();
  });

  it('reports the chosen value on change', () => {
    const onValueChange = vi.fn();
    renderWithTheme(<NativeSelect items={ITEMS} testID="colour" onValueChange={onValueChange} />);
    fireEvent.change(screen.getByTestId('colour'), { target: { value: 'green' } });
    expect(onValueChange).toHaveBeenCalledWith('green');
  });

  // The native picker cannot disable a single option, so the component drops
  // the pick instead and a controlled value stays where it was.
  it('reports nothing when a disabled option is picked', () => {
    const onValueChange = vi.fn();
    renderWithTheme(
      <NativeSelect
        items={[...ITEMS, { label: 'Grey', value: 'grey', enabled: false }]}
        testID="colour"
        onValueChange={onValueChange}
      />,
    );
    fireEvent.change(screen.getByTestId('colour'), { target: { value: 'grey' } });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('renders a visible label', () => {
    renderWithTheme(<NativeSelect items={ITEMS} label="Favourite colour" />);
    expect(screen.getByText('Favourite colour')).toBeInTheDocument();
  });

  it('announces an error message', () => {
    renderWithTheme(<NativeSelect items={ITEMS} error="Required field" />);
    expect(screen.getByText('Required field')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Required field');
  });

  it('is disabled when disabled is set', () => {
    renderWithTheme(<NativeSelect items={ITEMS} disabled testID="colour" />);
    expect(screen.getByTestId('colour')).toBeDisabled();
  });

  it('renders through a focus → blur cycle (stroke switches on focus)', () => {
    renderWithTheme(<NativeSelect items={ITEMS} testID="colour" />);
    const select = screen.getByTestId('colour');
    fireEvent.focus(select);
    expect(select).toBeInTheDocument();
    fireEvent.blur(select);
    expect(select).toBeInTheDocument();
  });

  // react-native-web gives React Native's `position: relative` default to View
  // and Text only. An unpositioned control is painted *under* the absolutely
  // positioned SketchBackground, so the solid fill hid its text (GHD-96).
  it('positions its picker so the solid sketch fill cannot cover it on web', () => {
    renderWithTheme(<NativeSelect items={ITEMS} testID="colour" />);
    expect(getComputedStyle(screen.getByTestId('colour')).position).toBe('relative');
  });
});
