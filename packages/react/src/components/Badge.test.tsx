import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { toPx } from '../lib/units.js';
import {
  expectDecorativeSketchLayer,
  expectTracesRoundedRect,
  renderWithPinnedSeed,
} from '../test/sketch.js';
import { Badge } from './Badge.js';

describe('Badge', () => {
  const SKETCH = {
    roughness: tokens.comp.badge.sketch.roughness,
    bowing: tokens.comp.badge.sketch.bowing,
    fillStyle: 'solid',
  } as const;

  it('draws a pill that follows comp.badge.radius', () => {
    const { container } = renderWithPinnedSeed(<Badge>New</Badge>);
    expectTracesRoundedRect(container, toPx(tokens.comp.badge.radius), SKETCH);
  });

  it.each([
    [12, 12],
    ['12px', 12],
    [0, 0],
  ])(
    'traces a caller style.borderRadius (%s) instead of the token, like Card (GHD-89)',
    (borderRadius, radius) => {
      const { container } = renderWithPinnedSeed(<Badge style={{ borderRadius }}>New</Badge>);
      expectTracesRoundedRect(container, radius, SKETCH);
    },
  );

  it('renders its children', () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('draws a decorative sketch fill in its own stacking context', () => {
    const { container } = render(<Badge>x</Badge>);
    expectDecorativeSketchLayer(container);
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
