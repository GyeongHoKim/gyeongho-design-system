import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { darkTheme, lightTheme, renderWithTheme } from '../test-utils.js';
import type { Theme } from '../theme/theme.js';
import { Checkbox } from './Checkbox.js';

describe('Checkbox', () => {
  it('renders its label with the checkbox role', () => {
    renderWithTheme(<Checkbox label="Subscribe" />);
    expect(screen.getByRole('checkbox', { name: 'Subscribe' })).toBeInTheDocument();
  });

  it('toggles uncontrolled via press', () => {
    renderWithTheme(<Checkbox label="Subscribe" />);
    const field = screen.getByRole('checkbox', { name: 'Subscribe' });
    expect(field).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(field);
    expect(field).toHaveAttribute('aria-checked', 'true');
  });

  it('calls onCheckedChange with the next value', () => {
    const onCheckedChange = vi.fn();
    renderWithTheme(<Checkbox label="Subscribe" onCheckedChange={onCheckedChange} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Subscribe' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('respects a controlled checked value', () => {
    const onCheckedChange = vi.fn();
    renderWithTheme(
      <Checkbox label="Subscribe" checked={false} onCheckedChange={onCheckedChange} />,
    );
    const field = screen.getByRole('checkbox', { name: 'Subscribe' });
    fireEvent.click(field);
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    // Controlled: the caller didn't update `checked`, so it stays false.
    expect(field).toHaveAttribute('aria-checked', 'false');
  });

  it('exposes mixed via aria-checked when indeterminate', () => {
    renderWithTheme(<Checkbox label="Select all" indeterminate />);
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toHaveAttribute(
      'aria-checked',
      'mixed',
    );
  });

  it('does not toggle when disabled', () => {
    const onCheckedChange = vi.fn();
    renderWithTheme(<Checkbox label="Locked" disabled onCheckedChange={onCheckedChange} />);
    const field = screen.getByRole('checkbox', { name: 'Locked' });
    expect(field).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(field);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  // GHD-97: an indeterminate checkbox drew its white mark on the white unchecked
  // fill (1:1). The mixed state uses the checked palette, like native controls.
  describe('indeterminate palette (GHD-97)', () => {
    /** Lay out the box (react-native-web never fires onLayout under jsdom). */
    function layoutBox(container: HTMLElement) {
      act(() => {
        for (const node of Array.from(container.querySelectorAll('*'))) {
          const handler = (node as Element & { __reactLayoutHandler?: (e: unknown) => void })
            .__reactLayoutHandler;
          handler?.({ nativeEvent: { layout: { x: 0, y: 0, width: 24, height: 24 } } });
        }
      });
    }

    /** The fill and outline colours of the sketch box (the first svg). */
    function boxColors(container: HTMLElement): {
      fill: Set<string | null>;
      stroke: Set<string | null>;
    } {
      layoutBox(container);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      const paths = Array.from(svg?.querySelectorAll('path') ?? []);
      return {
        fill: new Set(paths.map((p) => p.getAttribute('fill')).filter((v) => v !== 'none')),
        stroke: new Set(
          paths
            .filter((p) => p.getAttribute('fill') === 'none')
            .map((p) => p.getAttribute('stroke')),
        ),
      };
    }

    it.each([
      ['light', lightTheme],
      ['dark', darkTheme],
    ] as const)(
      'fills an unchecked indeterminate box with the checked palette (%s)',
      (_n, theme: Theme) => {
        const { container } = renderWithTheme(
          <Checkbox label="Select all" indeterminate checked={false} />,
          theme,
        );
        const colors = boxColors(container);
        expect(colors.fill).toEqual(new Set([theme.colors.checkboxBgCheckedDefault]));
        expect(colors.stroke).toEqual(new Set([theme.colors.checkboxStrokeChecked]));
      },
    );

    it('uses the checked disabled fill when disabled and indeterminate', () => {
      const { container } = renderWithTheme(<Checkbox label="Select all" indeterminate disabled />);
      expect(boxColors(container).fill).toEqual(
        new Set([lightTheme.colors.checkboxBgCheckedDisabled]),
      );
    });

    it('keeps the unchecked palette when neither checked nor indeterminate', () => {
      const { container } = renderWithTheme(<Checkbox label="Select all" />);
      expect(boxColors(container).fill).toEqual(
        new Set([lightTheme.colors.checkboxBgUncheckedDefault]),
      );
    });

    it('still emits the toggled checked value on press', () => {
      const onCheckedChange = vi.fn();
      renderWithTheme(
        <Checkbox
          label="Select all"
          indeterminate
          checked={false}
          onCheckedChange={onCheckedChange}
        />,
      );
      fireEvent.click(screen.getByRole('checkbox', { name: 'Select all' }));
      expect(onCheckedChange).toHaveBeenCalledWith(true);
    });
  });
});
