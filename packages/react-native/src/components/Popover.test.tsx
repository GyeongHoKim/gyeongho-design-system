import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  floatingPanelOf,
  lightTheme,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
  stubWindowRect,
} from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { Popover } from './Popover.js';

describe('Popover', () => {
  it('renders a collapsed trigger', () => {
    renderWithTheme(
      <Popover triggerLabel="More" trigger={<Text>More</Text>} testID="pop">
        <Text>Panel body</Text>
      </Popover>,
    );
    expect(screen.getByTestId('pop')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Panel body')).toBeNull();
  });

  it('opens on press and shows the panel', () => {
    renderWithTheme(
      <Popover triggerLabel="More" trigger={<Text>More</Text>} testID="pop">
        <Text>Panel body</Text>
      </Popover>,
    );
    fireEvent.click(screen.getByTestId('pop'));
    expect(screen.getByText('Panel body')).toBeInTheDocument();
  });

  it('places the panel below the trigger, at least as wide as it', async () => {
    renderWithTheme(
      <Popover triggerLabel="More" trigger={<Text>More</Text>} testID="pop">
        <Text>Panel body</Text>
      </Popover>,
    );
    const width = lightTheme.overlayMinWidths.popover + 40;
    stubWindowRect(screen.getByTestId('pop'), { x: 24, y: 100, width, height: 32 });
    fireEvent.click(screen.getByTestId('pop'));
    await waitFor(() => {
      const panel = getComputedStyle(floatingPanelOf(screen.getByText('Panel body')));
      expect(panel.top).toBe(`${100 + 32 + lightTheme.spacing.xs}px`);
      expect(panel.left).toBe('24px');
      expect(panel.minWidth).toBe(`${width}px`);
    });
  });

  it('reports open state via onOpenChange', () => {
    const onOpenChange = vi.fn();
    renderWithTheme(
      <Popover
        triggerLabel="More"
        trigger={<Text>More</Text>}
        onOpenChange={onOpenChange}
        testID="pop"
      >
        <Text>Panel body</Text>
      </Popover>,
    );
    fireEvent.click(screen.getByTestId('pop'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('stays closed under a controlled open={false} until the parent opens it', () => {
    const onOpenChange = vi.fn();
    const popover = (open: boolean) => (
      <Popover
        triggerLabel="More"
        trigger={<Text>More</Text>}
        open={open}
        onOpenChange={onOpenChange}
        testID="pop"
      >
        <Text>Panel body</Text>
      </Popover>
    );
    const { rerender } = renderWithTheme(popover(false));
    fireEvent.click(screen.getByTestId('pop'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByTestId('pop')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Panel body')).toBeNull();
    rerender(popover(true));
    expect(screen.getByTestId('pop')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Panel body')).toBeInTheDocument();
  });

  it('places the panel below the trigger when the parent opens it', async () => {
    const popover = (open: boolean) => (
      <Popover triggerLabel="More" trigger={<Text>More</Text>} open={open} testID="pop">
        <Text>Panel body</Text>
      </Popover>
    );
    const { rerender } = renderWithTheme(popover(false));
    stubWindowRect(screen.getByTestId('pop'), { x: 24, y: 100, width: 80, height: 32 });
    rerender(popover(true));
    await waitFor(() => {
      const panel = getComputedStyle(floatingPanelOf(screen.getByText('Panel body')));
      expect(panel.top).toBe(`${100 + 32 + lightTheme.spacing.xs}px`);
      expect(panel.left).toBe('24px');
    });
  });

  it('does not open when disabled (dark theme)', () => {
    renderWithTheme(
      <Popover triggerLabel="More" trigger={<Text>More</Text>} disabled testID="pop">
        <Text>Panel body</Text>
      </Popover>,
      darkTheme,
    );
    fireEvent.click(screen.getByTestId('pop'));
    expect(screen.queryByText('Panel body')).toBeNull();
  });
});

describe('Popover overlay on the web (GHD-117)', () => {
  const openPopover = () => {
    renderWithTheme(
      <Popover triggerLabel="More" trigger={<Text>More</Text>} testID="pop">
        <Text>Panel</Text>
      </Popover>,
    );
    fireEvent.click(screen.getByTestId('pop'));
  };

  it('names the overlay dialog after the trigger', () => {
    openPopover();
    expectNamedOverlay('More');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    openPopover();
    const close = await panelCloseButton('Close popover');
    fireEvent.click(close);
    await waitFor(() => expect(modalOverlay()).toBeNull());
  });

  // Children with their own close control would make two buttons with one name.
  it('leaves the Close button out with closeButton={false}', () => {
    renderWithTheme(
      <Popover triggerLabel="More" trigger={<Text>More</Text>} testID="pop" closeButton={false}>
        <Text>Panel</Text>
      </Popover>,
    );
    fireEvent.click(screen.getByTestId('pop'));
    expect(screen.queryByRole('button', { name: 'Close popover' })).toBeNull();
  });

  it('keeps the scrim out of focus', () => {
    openPopover();
    expectScrimOutOfFocus(screen.getByTestId('pop-scrim'));
  });

  it('removes the overlay as soon as it closes', () => {
    openPopover();
    fireEvent.click(screen.getByTestId('pop-scrim'));
    expect(modalOverlay()).toBeNull();
  });
});
