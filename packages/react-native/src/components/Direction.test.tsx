import { screen } from '@testing-library/react';
import { I18nManager } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { type Direction, DirectionProvider, useDirection } from './Direction.js';

function Probe({ readDirection = useDirection }: { readDirection?: () => Direction }) {
  return <Text>dir:{readDirection()}</Text>;
}

describe('Direction', () => {
  it('defaults to ltr when no provider is present (LTR app)', () => {
    renderWithTheme(<Probe />);
    expect(screen.getByText('dir:ltr')).toBeInTheDocument();
  });

  describe('in a right-to-left app', () => {
    // react-native-web has no isRTL of its own, so restoring may mean removing it.
    const original = Object.getOwnPropertyDescriptor(I18nManager, 'isRTL');

    afterEach(() => {
      if (original) {
        Object.defineProperty(I18nManager, 'isRTL', original);
      } else {
        Reflect.deleteProperty(I18nManager, 'isRTL');
      }
      vi.resetModules();
    });

    // The default is read once, when the module loads, so load a fresh copy
    // after switching the app's direction.
    it('defaults to rtl when no provider is present', async () => {
      Object.defineProperty(I18nManager, 'isRTL', { value: true, configurable: true });
      vi.resetModules();
      const fresh = await import('./Direction.js');
      renderWithTheme(<Probe readDirection={fresh.useDirection} />);
      expect(screen.getByText('dir:rtl')).toBeInTheDocument();
    });
  });

  it('propagates an explicit rtl direction from the provider', () => {
    renderWithTheme(
      <DirectionProvider dir="rtl">
        <Probe />
      </DirectionProvider>,
    );
    expect(screen.getByText('dir:rtl')).toBeInTheDocument();
  });

  it('propagates an explicit ltr direction from the provider', () => {
    renderWithTheme(
      <DirectionProvider dir="ltr">
        <Probe />
      </DirectionProvider>,
    );
    expect(screen.getByText('dir:ltr')).toBeInTheDocument();
  });
});
