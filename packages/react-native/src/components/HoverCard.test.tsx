import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  floatingPanelOf,
  lightTheme,
  longPress,
  modalOverlay,
  panelCloseButton,
  renderWithTheme,
  stubWindowRect,
} from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { HoverCard } from './HoverCard.js';

describe('HoverCard', () => {
  // On touch there is no hover, so this component opens on long-press.
  it('renders the trigger with a long-press hint', () => {
    renderWithTheme(
      <HoverCard triggerLabel="@ghost" trigger={<Text>@ghost</Text>} testID="hc">
        <Text>Preview</Text>
      </HoverCard>,
    );
    const trigger = screen.getByTestId('hc');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('@ghost')).toBeInTheDocument();
  });

  it('places the card below the trigger, at least as wide as it', async () => {
    renderWithTheme(
      <HoverCard triggerLabel="@ghost" trigger={<Text>@ghost</Text>} testID="hc">
        <Text>Preview</Text>
      </HoverCard>,
    );
    const width = lightTheme.overlayMinWidths.hoverCard + 40;
    stubWindowRect(screen.getByTestId('hc'), { x: 24, y: 100, width, height: 32 });
    longPress(screen.getByTestId('hc'));
    await waitFor(() => {
      const card = getComputedStyle(floatingPanelOf(screen.getByText('Preview')));
      expect(card.top).toBe(`${100 + 32 + lightTheme.spacing.xs}px`);
      expect(card.left).toBe('24px');
      expect(card.minWidth).toBe(`${width}px`);
    });
  });

  it('keeps the card closed by default (dark theme)', () => {
    renderWithTheme(
      <HoverCard triggerLabel="@ghost" trigger={<Text>@ghost</Text>} testID="hc">
        <Text>Preview</Text>
      </HoverCard>,
      darkTheme,
    );
    expect(screen.queryByText('Preview')).toBeNull();
  });
});

describe('HoverCard overlay on the web (GHD-117)', () => {
  const openCard = () => {
    renderWithTheme(
      <HoverCard triggerLabel="@ghost" trigger={<Text>@ghost</Text>} testID="hc">
        <Text>Preview</Text>
      </HoverCard>,
    );
    longPress(screen.getByTestId('hc'));
    expect(screen.getByText('Preview')).toBeInTheDocument();
  };

  it('names the overlay dialog after the trigger', () => {
    openCard();
    expectNamedOverlay('@ghost');
  });

  // Touch screen readers have no Escape key, and on the web the scrim takes no focus.
  it('has a Close button in the panel for touch screen readers (GHD-120)', async () => {
    openCard();
    const close = await panelCloseButton('Close preview');
    fireEvent.click(close);
    await waitFor(() => expect(modalOverlay()).toBeNull());
  });

  it('keeps the scrim out of focus', () => {
    openCard();
    expectScrimOutOfFocus(screen.getByTestId('hc-scrim'));
  });

  it('removes the overlay as soon as it closes', () => {
    openCard();
    fireEvent.click(screen.getByTestId('hc-scrim'));
    expect(screen.queryByText('Preview')).toBeNull();
    expect(modalOverlay()).toBeNull();
  });
});
