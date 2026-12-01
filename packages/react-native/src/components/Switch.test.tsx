import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { darkTheme, lightTheme, renderWithTheme } from '../test-utils.js';
import type { Theme } from '../theme/theme.js';
import { Switch } from './Switch.js';

describe('Switch', () => {
  it('renders its label with the switch role', () => {
    renderWithTheme(<Switch label="Notifications" />);
    expect(screen.getByRole('switch', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('toggles uncontrolled via press', () => {
    renderWithTheme(<Switch label="Notifications" />);
    const field = screen.getByRole('switch', { name: 'Notifications' });
    expect(field).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(field);
    expect(field).toHaveAttribute('aria-checked', 'true');
  });

  it('calls onCheckedChange with the next value', () => {
    const onCheckedChange = vi.fn();
    renderWithTheme(<Switch label="Notifications" onCheckedChange={onCheckedChange} />);
    fireEvent.click(screen.getByRole('switch', { name: 'Notifications' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('does not toggle when disabled', () => {
    const onCheckedChange = vi.fn();
    renderWithTheme(<Switch label="Notifications" disabled onCheckedChange={onCheckedChange} />);
    fireEvent.click(screen.getByRole('switch', { name: 'Notifications' }));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('reflects a controlled `checked` prop without toggling itself', () => {
    const onCheckedChange = vi.fn();
    renderWithTheme(
      <Switch label="Notifications" checked={false} onCheckedChange={onCheckedChange} />,
    );
    const field = screen.getByRole('switch', { name: 'Notifications' });
    expect(field).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(field);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    // The parent didn't update `checked`, so the rendered state doesn't change.
    expect(field).toHaveAttribute('aria-checked', 'false');
  });

  // GHD-98: a white thumb on the light-grey off track measured ~1.1:1. The thumb
  // colour follows the state, like the track, so each pairing keeps 3:1.
  describe('thumb colour (GHD-98)', () => {
    /** Lay out the track (react-native-web never fires onLayout under jsdom). */
    function layoutTrack(container: HTMLElement) {
      act(() => {
        for (const node of Array.from(container.querySelectorAll('*'))) {
          const handler = (node as Element & { __reactLayoutHandler?: (e: unknown) => void })
            .__reactLayoutHandler;
          handler?.({ nativeEvent: { layout: { x: 0, y: 0, width: 48, height: 24 } } });
        }
      });
    }

    /** Every colour the thumb (the second sketch layer) paints with. */
    function thumbColors(container: HTMLElement): Set<string | null> {
      layoutTrack(container);
      const svgs = container.querySelectorAll('svg');
      expect(svgs.length).toBe(2);
      return new Set(
        Array.from((svgs[1] as SVGSVGElement).querySelectorAll('path')).flatMap((p) =>
          [p.getAttribute('fill'), p.getAttribute('stroke')].filter((v) => v !== 'none'),
        ),
      );
    }

    it.each([
      ['light', lightTheme],
      ['dark', darkTheme],
    ] as const)('uses the default thumb token while off (%s)', (_name, theme: Theme) => {
      const { container } = renderWithTheme(<Switch label="Notifications" />, theme);
      expect(thumbColors(container)).toEqual(new Set([theme.colors.switchThumbColorDefault]));
    });

    it.each([
      ['light', lightTheme],
      ['dark', darkTheme],
    ] as const)('uses the checked thumb token while on (%s)', (_name, theme: Theme) => {
      const { container } = renderWithTheme(<Switch label="Notifications" checked />, theme);
      expect(thumbColors(container)).toEqual(new Set([theme.colors.switchThumbColorChecked]));
    });

    it('uses the disabled thumb token when disabled, on or off', () => {
      const off = renderWithTheme(<Switch label="Off" disabled />);
      expect(thumbColors(off.container)).toEqual(
        new Set([lightTheme.colors.switchThumbColorDisabled]),
      );
      const on = renderWithTheme(<Switch label="On" disabled checked />);
      expect(thumbColors(on.container)).toEqual(
        new Set([lightTheme.colors.switchThumbColorDisabled]),
      );
    });
  });
});
