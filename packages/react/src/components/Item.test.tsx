import { rectangle, roundedRectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toPx } from '../lib/units.js';
import {
  expectDecorativeSketchLayer,
  expectTracesRoundedRect,
  renderWithPinnedSeed,
} from '../test/sketch.js';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from './Item.js';

vi.mock('@ghds/sketch-core', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@ghds/sketch-core')>();
  return { ...mod, rectangle: vi.fn(mod.rectangle), roundedRectangle: vi.fn(mod.roundedRectangle) };
});

describe('Item', () => {
  const SKETCH = {
    roughness: tokens.comp.item.sketch.roughness,
    bowing: tokens.comp.item.sketch.bowing,
  };

  afterEach(() => {
    vi.mocked(rectangle).mockClear();
    vi.mocked(roundedRectangle).mockClear();
  });

  it.each(['default', 'muted'] as const)(
    'does not generate sketch geometry for the %s variant, which draws no outline',
    (variant) => {
      render(
        <Item variant={variant} selected>
          x
        </Item>,
      );
      expect(rectangle).not.toHaveBeenCalled();
      expect(roundedRectangle).not.toHaveBeenCalled();
    },
  );

  it('traces the outline with comp.item.radius, like its rounded background (GHD-74)', () => {
    const { container } = renderWithPinnedSeed(
      <Item variant="outline" selected>
        <ItemContent>
          <ItemTitle>Invoices</ItemTitle>
        </ItemContent>
      </Item>,
    );
    expectTracesRoundedRect(container, toPx(tokens.comp.item.radius), SKETCH);
  });

  it('renders composed media, content and actions', () => {
    render(
      <Item>
        <ItemMedia>
          <span data-testid="media">◆</span>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Invoices</ItemTitle>
          <ItemDescription>Billing history</ItemDescription>
        </ItemContent>
        <ItemActions>
          <button type="button">Open</button>
        </ItemActions>
      </Item>,
    );
    expect(screen.getByTestId('media')).toBeInTheDocument();
    expect(screen.getByText('Invoices')).toBeInTheDocument();
    expect(screen.getByText('Billing history')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
  });

  it('draws a decorative sketch border only for the outline variant', () => {
    const { container: plain } = render(<Item>x</Item>);
    expect(plain.querySelector('svg')).toBeNull();

    const { container: outline } = render(<Item variant="outline">x</Item>);
    expectDecorativeSketchLayer(outline);
  });

  it('forwards a role to the root element', () => {
    render(
      <Item role="listitem" aria-label="row">
        x
      </Item>,
    );
    expect(screen.getByRole('listitem', { name: 'row' })).toBeInTheDocument();
  });

  it.each([12, '12px'])(
    'traces a caller style.borderRadius (%s) instead of the token (GHD-74)',
    (borderRadius) => {
      const { container } = renderWithPinnedSeed(
        <Item variant="outline" style={{ borderRadius }}>
          x
        </Item>,
      );
      expectTracesRoundedRect(container, 12, SKETCH);
    },
  );

  it('rings a selected row with an outline that only forced colors mode shows (GHD-142)', () => {
    const { container, rerender } = render(<Item>x</Item>);
    expect(container.querySelector('span')).toBeNull();

    rerender(<Item selected>x</Item>);
    const ring = container.querySelector('span') as HTMLElement;
    expect(ring).toHaveAttribute('aria-hidden', 'true');
    expect(ring.style.outline).toContain('transparent');
    // An inline outline on the row itself would hide the focus ring.
    expect((container.firstElementChild as HTMLElement).style.outline).toBe('');
  });
});
