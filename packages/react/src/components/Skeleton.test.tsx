import { roundedRectangle, setForcedSeed } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { toPx } from '../lib/units.js';
import { Skeleton, type SkeletonVariant } from './Skeleton.js';

describe('Skeleton', () => {
  afterEach(() => setForcedSeed(null));

  const roundedCases: { variant: SkeletonVariant; radius: string }[] = [
    { variant: 'rect', radius: tokens.comp.skeleton.radius },
    { variant: 'text', radius: tokens.sys.radius.pill },
  ];

  for (const { variant, radius } of roundedCases) {
    it(`traces the ${variant} outline with its radius, like its rounded clip (GHD-75)`, () => {
      setForcedSeed(0x5eed);
      const { container } = render(<Skeleton variant={variant} />);
      // The mock ResizeObserver reports 160×48 (src/test/setup.ts).
      const inset = toPx(tokens.sys.border.width.default);
      const expected = roundedRectangle(
        inset,
        inset,
        160 - 2 * inset,
        48 - 2 * inset,
        toPx(radius),
        {
          roughness: tokens.comp.skeleton.sketch.roughness,
          bowing: tokens.comp.skeleton.sketch.bowing,
          fillStyle: 'solid',
          seed: 0x5eed,
        },
      );
      const ds = [...container.querySelectorAll('svg path')].map((p) => p.getAttribute('d'));
      expect(ds).toEqual(expect.arrayContaining(expected.strokePaths));
    });
  }

  it('is decorative (aria-hidden)', () => {
    const { container } = render(<Skeleton />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders a sketch fill', () => {
    const { container } = render(<Skeleton />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('applies an explicit width and height', () => {
    const { container } = render(<Skeleton width={120} height={12} />);
    expect(container.firstElementChild).toHaveStyle({ width: '120px', height: '12px' });
  });

  it('renders every variant without error', () => {
    const { container } = render(
      <>
        <Skeleton variant="rect" />
        <Skeleton variant="text" />
        <Skeleton variant="circle" />
      </>,
    );
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThanOrEqual(3);
  });

  it.each([0, '0px', 12])(
    'traces a caller style.borderRadius (%s) instead of the token (GHD-75)',
    (borderRadius) => {
      setForcedSeed(0x5eed);
      const { container } = render(<Skeleton style={{ borderRadius }} />);
      const inset = toPx(tokens.sys.border.width.default);
      const expected = roundedRectangle(
        inset,
        inset,
        160 - 2 * inset,
        48 - 2 * inset,
        toPx(String(borderRadius)),
        {
          roughness: tokens.comp.skeleton.sketch.roughness,
          bowing: tokens.comp.skeleton.sketch.bowing,
          fillStyle: 'solid',
          seed: 0x5eed,
        },
      );
      const ds = [...container.querySelectorAll('svg path')].map((p) => p.getAttribute('d'));
      expect(ds).toEqual(expect.arrayContaining(expected.strokePaths));
    },
  );
});
