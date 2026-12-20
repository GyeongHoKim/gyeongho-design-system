import { lightTokens } from '@ghds/tokens/rn';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { darkTheme, renderWithTheme } from '../test-utils.js';
import { lightTheme } from '../theme/theme.js';
import { Icon } from './Icon.js';
import { ToggleGroup, ToggleGroupItem } from './ToggleGroup.js';

describe('ToggleGroup', () => {
  it('renders its items', () => {
    renderWithTheme(
      <ToggleGroup accessibilityLabel="Align" testID="grp">
        <ToggleGroupItem value="left" label="Left" />
        <ToggleGroupItem value="center" label="Center" />
      </ToggleGroup>,
    );
    expect(screen.getByRole('button', { name: 'Left' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Center' })).toBeInTheDocument();
  });

  it('wraps horizontal groups and keeps vertical groups in one column', () => {
    const { rerender } = renderWithTheme(
      <ToggleGroup accessibilityLabel="Align" testID="grp">
        <ToggleGroupItem value="left" label="Left" />
      </ToggleGroup>,
    );
    expect(screen.getByTestId('grp')).toHaveStyle({ flexWrap: 'wrap' });
    rerender(
      <ToggleGroup accessibilityLabel="Align" testID="grp" orientation="column">
        <ToggleGroupItem value="left" label="Left" />
      </ToggleGroup>,
    );
    expect(screen.getByTestId('grp')).toHaveStyle({ flexWrap: 'nowrap' });
  });

  it('selects a single value and reflects aria-pressed', () => {
    const onValueChange = vi.fn();
    renderWithTheme(
      <ToggleGroup type="single" onValueChange={onValueChange}>
        <ToggleGroupItem value="left" label="Left" />
        <ToggleGroupItem value="center" label="Center" />
      </ToggleGroup>,
    );
    const left = screen.getByRole('button', { name: 'Left' });
    expect(left).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(left);
    expect(onValueChange).toHaveBeenCalledWith(['left']);
    expect(left).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps at most one selected in single mode', () => {
    const onValueChange = vi.fn();
    renderWithTheme(
      <ToggleGroup type="single" defaultValue={['left']} onValueChange={onValueChange}>
        <ToggleGroupItem value="left" label="Left" />
        <ToggleGroupItem value="center" label="Center" />
      </ToggleGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Center' }));
    expect(onValueChange).toHaveBeenCalledWith(['center']);
  });

  it('accumulates selection in multiple mode (dark theme)', () => {
    const onValueChange = vi.fn();
    renderWithTheme(
      <ToggleGroup type="multiple" defaultValue={['left']} onValueChange={onValueChange}>
        <ToggleGroupItem value="left" label="Left" />
        <ToggleGroupItem value="center" label="Center" />
      </ToggleGroup>,
      darkTheme,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Center' }));
    expect(onValueChange).toHaveBeenCalledWith(['left', 'center']);
  });

  it('does not toggle disabled items', () => {
    const onValueChange = vi.fn();
    renderWithTheme(
      <ToggleGroup onValueChange={onValueChange}>
        <ToggleGroupItem value="left" label="Left" disabled />
      </ToggleGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Left' }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  /** Stroke colour of every path in the icon rendered with `testID`. */
  function iconStrokes(testID: string): (string | null)[] {
    return Array.from(screen.getByTestId(testID).querySelectorAll('path')).map((p) =>
      p.getAttribute('stroke'),
    );
  }

  // See the matching Toggle test (GHD-96).
  it('draws a leading icon in the label colour of a selected item', () => {
    renderWithTheme(
      <ToggleGroup type="single" defaultValue={['left']}>
        <ToggleGroupItem value="left" label="Left">
          <Icon name="star" testID="ico" />
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(new Set(iconStrokes('ico'))).toEqual(new Set([lightTheme.colors.toggleTextPressed]));
  });

  it('reports presses but follows a controlled value', () => {
    const onValueChange = vi.fn();
    const { rerender } = renderWithTheme(
      <ToggleGroup type="single" value={['left']} onValueChange={onValueChange}>
        <ToggleGroupItem value="left" label="Left" />
        <ToggleGroupItem value="center" label="Center" />
      </ToggleGroup>,
    );
    const left = screen.getByRole('button', { name: 'Left' });
    const center = screen.getByRole('button', { name: 'Center' });
    fireEvent.click(center);
    expect(onValueChange).toHaveBeenCalledWith(['center']);
    expect(left).toHaveAttribute('aria-pressed', 'true');
    expect(center).toHaveAttribute('aria-pressed', 'false');
    rerender(
      <ToggleGroup type="single" value={['center']} onValueChange={onValueChange}>
        <ToggleGroupItem value="left" label="Left" />
        <ToggleGroupItem value="center" label="Center" />
      </ToggleGroup>,
    );
    expect(left).toHaveAttribute('aria-pressed', 'false');
    expect(center).toHaveAttribute('aria-pressed', 'true');
  });

  it('spaces items by comp.toggleGroup.gap and pads them like a Toggle', () => {
    renderWithTheme(
      <ToggleGroup accessibilityLabel="Align" testID="grp">
        <ToggleGroupItem value="left" label="Left" />
      </ToggleGroup>,
    );
    expect(getComputedStyle(screen.getByTestId('grp')).gap).toBe(
      `${lightTokens.comp.toggleGroup.gap}px`,
    );
    const face = screen.getByText('Left').parentElement as HTMLElement;
    const { padding } = lightTokens.comp.toggle;
    expect(getComputedStyle(face).paddingLeft).toBe(`${padding.horizontal}px`);
    expect(getComputedStyle(face).paddingTop).toBe(`${padding.vertical}px`);
  });
});
