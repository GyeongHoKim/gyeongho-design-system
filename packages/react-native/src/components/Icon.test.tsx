import { iconNames } from '@ghds/icons';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Icon } from './Icon.js';

describe('Icon', () => {
  it('renders an svg with sketch path geometry', () => {
    const { container } = renderWithTheme(<Icon name="check" />);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelectorAll('path').length).toBeGreaterThan(0);
  });

  // React Native lays every view out as `position: relative`, and
  // react-native-web gives View and Text that default, but not the svg that
  // react-native-svg renders. Unpositioned, an icon is painted *under* an
  // absolutely positioned SketchBackground on web, so a checked Checkbox hid
  // its check mark behind the solid fill (GHD-96).
  it('is positioned like a React Native view, so a sketch background cannot cover it on web', () => {
    const { container } = renderWithTheme(<Icon name="check" />);
    expect(container.querySelector('svg')?.style.position).toBe('relative');
  });

  it('sizes the svg from the icon-size token (lg → 32)', () => {
    const { container } = renderWithTheme(<Icon name="home" size="lg" />);
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('32');
  });

  it('renders identical geometry for the same icon (deterministic seed)', () => {
    const a = renderWithTheme(<Icon name="star" />).container.querySelector('svg')?.innerHTML;
    const b = renderWithTheme(<Icon name="star" />).container.querySelector('svg')?.innerHTML;
    expect(a).toBe(b);
  });

  it('renders every icon in the set without error', () => {
    for (const name of iconNames) {
      const { container, unmount } = renderWithTheme(<Icon name={name} />);
      expect(container.querySelectorAll('path').length).toBeGreaterThan(0);
      unmount();
    }
  });

  it('exposes a labelled icon as an accessible image (iOS needs `accessible`)', () => {
    renderWithTheme(<Icon name="info" label="Info" testID="i" />);
    const svg = screen.getByTestId('i');
    expect(svg).toHaveAttribute('data-accessible', 'true');
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute('aria-label', 'Info');
    expect(svg).not.toHaveAttribute('data-accessibility-elements-hidden');
    expect(svg).toHaveAttribute('data-important-for-accessibility', 'auto');
  });

  it.each([undefined, ''])('hides an icon without a label (%j) from assistive tech', (label) => {
    renderWithTheme(<Icon name="info" label={label} testID="i" />);
    const svg = screen.getByTestId('i');
    expect(svg).not.toHaveAttribute('data-accessible', 'true');
    expect(svg).not.toHaveAttribute('role');
    expect(svg).not.toHaveAttribute('aria-label');
    expect(svg).toHaveAttribute('data-accessibility-elements-hidden', 'true');
    expect(svg).toHaveAttribute('data-important-for-accessibility', 'no-hide-descendants');
  });
});
