import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  darkTheme,
  expectNamedOverlay,
  expectScrimOutOfFocus,
  longPress,
  modalOverlay,
  renderWithTheme,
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
