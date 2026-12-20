import { act, fireEvent, renderHook, screen } from '@testing-library/react';
import type { View } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { AnchoredOverlayModal, anchoredPanelPosition, useAnchor } from './anchoredOverlay.js';
import {
  expectNamedOverlay,
  expectScrimOutOfFocus,
  modalOverlay,
  renderWithTheme,
} from './test-utils.js';
import { Text } from './theme/primitives.js';

/** A view whose `measureInWindow` reports this box at once. */
function measuredView(x: number, y: number, width: number, height: number): View {
  return {
    measureInWindow: (callback: (x: number, y: number, w: number, h: number) => void) =>
      callback(x, y, width, height),
  } as unknown as View;
}

describe('anchoredPanelPosition', () => {
  it('puts the panel the gap below the anchor, at its left edge', () => {
    expect(anchoredPanelPosition({ x: 24, y: 100, width: 80, height: 32 }, 4)).toEqual({
      position: 'absolute',
      top: 136,
      left: 24,
    });
  });

  it('puts the panel at the top left of the window before the first measurement', () => {
    expect(anchoredPanelPosition(null, 4)).toEqual({ position: 'absolute', top: 4, left: 0 });
  });
});

describe('useAnchor', () => {
  it('starts with no anchor', () => {
    const { result } = renderHook(() => useAnchor());
    expect(result.current.anchor).toBeNull();
  });

  it('stores the measured box of the view', () => {
    const { result } = renderHook(() => useAnchor());
    act(() => result.current.measure(measuredView(24, 100, 80, 32)));
    expect(result.current.anchor).toEqual({ x: 24, y: 100, width: 80, height: 32 });
  });

  it('keeps the last anchor when there is no view to measure', () => {
    const { result } = renderHook(() => useAnchor());
    act(() => result.current.measure(measuredView(24, 100, 80, 32)));
    act(() => result.current.measure(null));
    expect(result.current.anchor).toEqual({ x: 24, y: 100, width: 80, height: 32 });
  });
});

describe('AnchoredOverlayModal', () => {
  const renderOverlay = (visible: boolean, onClose = vi.fn()) => {
    renderWithTheme(
      <AnchoredOverlayModal visible={visible} label="Actions" onClose={onClose} testID="menu">
        <Text>Panel</Text>
      </AnchoredOverlayModal>,
    );
    return onClose;
  };

  it('shows nothing while hidden', () => {
    renderOverlay(false);
    expect(modalOverlay()).toBeNull();
    expect(screen.queryByText('Panel')).toBeNull();
  });

  it('shows the panel in an overlay dialog named after the label', () => {
    renderOverlay(true);
    expectNamedOverlay('Actions');
    expect(screen.getByText('Panel')).toBeInTheDocument();
  });

  it('closes from a scrim that takes no focus and does not wrap the panel', () => {
    const onClose = renderOverlay(true);
    const scrim = screen.getByTestId('menu-scrim');
    expectScrimOutOfFocus(scrim);
    expect(scrim).not.toContainElement(screen.getByText('Panel'));
    fireEvent.click(scrim);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
