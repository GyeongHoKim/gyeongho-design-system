import { roundedRectangle, setForcedSeed } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { toPx } from '../lib/units.js';
import { Badge } from './Badge.js';

describe('Badge', () => {
  afterEach(() => setForcedSeed(null));

  it('draws a pill that follows comp.badge.radius', () => {
    setForcedSeed(0x5eed);
    const { container } = render(<Badge>New</Badge>);
    // The mock ResizeObserver reports 160×48 (src/test/setup.ts).
    const inset = toPx(tokens.sys.border.width.default);
    const expected = roundedRectangle(
      inset,
      inset,
      160 - 2 * inset,
      48 - 2 * inset,
      toPx(tokens.comp.badge.radius),
      {
        roughness: tokens.comp.badge.sketch.roughness,
        bowing: tokens.comp.badge.sketch.bowing,
        seed: 0x5eed,
        fillStyle: 'solid',
      },
    );
    const ds = [...container.querySelectorAll('svg path')].map((p) => p.getAttribute('d'));
    expect(ds).toEqual(expect.arrayContaining(expected.strokePaths));
  });

  it.each([
    [12, 12],
    ['12px', 12],
    [0, 0],
  ])(
    'traces a caller style.borderRadius (%s) instead of the token, like Card (GHD-89)',
    (borderRadius, radius) => {
      setForcedSeed(0x5eed);
      const { container } = render(<Badge style={{ borderRadius }}>New</Badge>);
      const inset = toPx(tokens.sys.border.width.default);
      const expected = roundedRectangle(inset, inset, 160 - 2 * inset, 48 - 2 * inset, radius, {
        roughness: tokens.comp.badge.sketch.roughness,
        bowing: tokens.comp.badge.sketch.bowing,
        seed: 0x5eed,
        fillStyle: 'solid',
      });
      const ds = [...container.querySelectorAll('svg path')].map((p) => p.getAttribute('d'));
      expect(ds).toEqual(expect.arrayContaining(expected.strokePaths));
    },
  );

  it('renders its children', () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('renders a decorative sketch surface with fill geometry', () => {
    const { container } = render(<Badge variant="success">Done</Badge>);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('isolates the sketch layer in its own stacking context', () => {
    // Regression (GHD-44): the sketch surface paints at `z-index: -1` and must
    // stay scoped to the badge, or an opaque-background ancestor paints over it.
    const { container } = render(<Badge>x</Badge>);
    const svg = container.querySelector('svg');
    expect(svg?.parentElement).toHaveStyle({ isolation: 'isolate' });
  });

  it('forwards arbitrary props such as role to the root element', () => {
    render(
      <Badge role="status" aria-label="3 unread">
        3
      </Badge>,
    );
    expect(screen.getByRole('status', { name: '3 unread' })).toBeInTheDocument();
  });
});
