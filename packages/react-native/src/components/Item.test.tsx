import { fireEvent, screen } from '@testing-library/react';
import { Text } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import {
  cssColor,
  fireLayout,
  lightTheme,
  outlineStrokes,
  renderWithTheme,
} from '../test-utils.js';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from './Item.js';

describe('Item', () => {
  it('renders composed sub-components', () => {
    renderWithTheme(
      <Item testID="row">
        <ItemMedia>
          <Text>icon</Text>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Title text</ItemTitle>
          <ItemDescription>Description text</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Text>action</Text>
        </ItemActions>
      </Item>,
    );
    expect(screen.getByTestId('row')).toBeInTheDocument();
    expect(screen.getByText('Title text')).toBeInTheDocument();
    expect(screen.getByText('Description text')).toBeInTheDocument();
    expect(screen.getByText('action')).toBeInTheDocument();
  });

  it('outlines only the outline variant', () => {
    renderWithTheme(
      <>
        <Item variant="outline" testID="outlined">
          <ItemTitle>Outlined</ItemTitle>
        </Item>
        <Item testID="plain">
          <ItemTitle>Plain</ItemTitle>
        </Item>
      </>,
    );
    fireLayout('outlined', { width: 240, height: 48 });
    fireLayout('plain', { width: 240, height: 48 });
    expect(new Set(outlineStrokes('outlined'))).toEqual(
      new Set([lightTheme.colors.itemStrokeDefault]),
    );
    expect(outlineStrokes('plain')).toEqual([]);
  });

  it.each([
    ['a muted row', { variant: 'muted' }, lightTheme.colors.itemBgHover],
    ['a selected row', { selected: true }, lightTheme.colors.itemBgSelected],
    [
      'a selected muted row',
      { variant: 'muted', selected: true },
      lightTheme.colors.itemBgSelected,
    ],
  ] as const)('fills %s with its background token', (_name, props, color) => {
    renderWithTheme(
      <Item {...props} testID="row">
        <ItemTitle>Row</ItemTitle>
      </Item>,
    );
    expect(getComputedStyle(screen.getByTestId('row')).backgroundColor).toBe(cssColor(color));
  });

  it('is exposed as a button and fires onPress when pressable', () => {
    const onPress = vi.fn();
    renderWithTheme(
      <Item onPress={onPress} testID="pressable" accessibilityLabel="Open row">
        <ItemContent>
          <ItemTitle>Press me</ItemTitle>
        </ItemContent>
      </Item>,
    );
    const row = screen.getByTestId('pressable');
    expect(row).toHaveAttribute('aria-label', 'Open row');
    fireEvent.click(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
