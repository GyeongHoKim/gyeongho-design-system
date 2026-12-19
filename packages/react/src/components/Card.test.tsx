import { roundedRectangle, setForcedSeed } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toPx } from '../lib/units.js';
import { Card, CardLink, type CardLinkProps, type CardVariant } from './Card.js';

// jsdom has no PointerEvent; a minimal one carries `pointerType` through.
class TestPointerEvent extends MouseEvent {
  pointerType: string;
  constructor(type: string, init: MouseEventInit & { pointerType?: string } = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? '';
  }
}

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((n) => n + 1)}>
      count {count}
    </button>
  );
}

describe('Card', () => {
  it('draws the plain surface with comp.card.radius corners, like gh-card and RN Card (GHD-74)', () => {
    setForcedSeed(0x5eed);
    try {
      const { container } = render(<Card>Body</Card>);
      // The mock ResizeObserver reports 160×48 (src/test/setup.ts).
      const inset = toPx(tokens.sys.border.width.default);
      const expected = roundedRectangle(
        inset,
        inset,
        160 - 2 * inset,
        48 - 2 * inset,
        toPx(tokens.comp.card.radius),
        {
          fillStyle: 'solid',
          roughness: tokens.comp.card.sketch.roughness,
          bowing: tokens.comp.card.sketch.bowing,
          hachureGap: tokens.sys.sketch.hachureGap,
          hachureAngle: tokens.sys.sketch.hachureAngle,
          seed: 0x5eed,
        },
      );
      const ds = [...container.querySelectorAll('svg path')].map((p) => p.getAttribute('d'));
      expect(ds).toEqual(expect.arrayContaining(expected.strokePaths));
      // The root shares the radius, so the focus ring follows the rounded corners.
      expect((container.firstElementChild as HTMLElement).style.borderRadius).toBe(
        tokens.comp.card.radius,
      );
    } finally {
      setForcedSeed(null);
    }
  });

  it('renders its children', () => {
    render(
      <Card>
        <h2>Title</h2>
        <p>Body copy</p>
      </Card>,
    );
    expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument();
    expect(screen.getByText('Body copy')).toBeInTheDocument();
  });

  it('renders a decorative sketch surface with fill geometry', () => {
    const { container } = render(<Card>content</Card>);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('isolates the sketch layer in its own stacking context', () => {
    // Regression (GHD-44): the sketch surface paints at `z-index: -1` and must
    // stay scoped to the card, or an opaque-background ancestor paints over it.
    const { container } = render(<Card>content</Card>);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.parentElement).toHaveStyle({ isolation: 'isolate' });
  });

  it('forwards arbitrary props such as role to the root element', () => {
    render(
      <Card role="region" aria-label="Stats">
        x
      </Card>,
    );
    expect(screen.getByRole('region', { name: 'Stats' })).toBeInTheDocument();
  });

  describe('paper variants', () => {
    it('renders no sketch surface for sticky and lined', () => {
      const sticky = render(<Card variant="sticky">x</Card>);
      expect(sticky.container.querySelector('svg')).toBeNull();
      const lined = render(<Card variant="lined">x</Card>);
      expect(lined.container.querySelector('svg')).toBeNull();
    });

    it('draws the lined margin line as a decorative element on the inline-start edge', () => {
      const { container } = render(<Card variant="lined">x</Card>);
      const line = container.querySelector('[data-card-margin-line]') as HTMLElement;
      expect(line).not.toBeNull();
      expect(line).toHaveAttribute('aria-hidden', 'true');
      expect(line.style.insetInlineStart).toContain('var(--comp-card-lined-margin-offset');
      expect(line.style.left).toBe('');
      // Behind in-flow children, inside the card's own stacking context.
      expect(line.style.zIndex).toBe('-1');
      expect(line.parentElement?.style.isolation).toBe('isolate');
    });

    it('draws no margin line on sticky or plain', () => {
      const sticky = render(<Card variant="sticky">x</Card>);
      expect(sticky.container.querySelector('[data-card-margin-line]')).toBeNull();
      const plain = render(<Card>x</Card>);
      expect(plain.container.querySelector('[data-card-margin-line]')).toBeNull();
    });

    it('keeps the sketch surface for the default plain variant', () => {
      const { container } = render(<Card>x</Card>);
      expect(container.querySelector('svg')).not.toBeNull();
    });

    it('renders an unknown variant as plain', () => {
      const { container } = render(
        <Card variant={'foo' as CardVariant} data-testid="c">
          x
        </Card>,
      );
      expect(container.querySelector('svg')).not.toBeNull();
      expect(screen.getByTestId('c').style.backgroundImage).toBe('');
    });

    it('merges consumer style last', () => {
      render(
        <Card variant="sticky" data-testid="c" style={{ marginTop: 8 }}>
          x
        </Card>,
      );
      expect(screen.getByTestId('c')).toHaveStyle({ marginTop: '8px' });
    });

    it('does not clip so fasteners can overhang', () => {
      render(
        <Card variant="lined" data-testid="c">
          x
        </Card>,
      );
      expect(screen.getByTestId('c').style.overflow).not.toBe('hidden');
    });
  });

  describe('fasteners', () => {
    it('renders an aria-hidden tape centred on the top edge', () => {
      const { container } = render(
        <Card variant="sticky" fastener="tape" tilt="left">
          x
        </Card>,
      );
      const tape = container.querySelector(
        'span[aria-hidden="true"]:not([data-card-edge])',
      ) as HTMLElement;
      expect(tape).not.toBeNull();
      expect(tape.style.left).toBe('50%');
      expect(tape.style.top).toContain('var(--comp-card-fastener-tape-height');
      expect(tape.style.transform).toContain('calc(-1 * calc(');
      expect(tape.style.transform).toContain('var(--comp-card-fastener-tape-tilt');
      expect(tape.getAttribute('tabindex')).toBeNull();
    });

    it('renders an aria-hidden pin svg with the tone head colour', () => {
      const { container } = render(
        <Card variant="sticky" tone="danger" fastener="pin">
          x
        </Card>,
      );
      const svg = container.querySelector('svg') as SVGElement;
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('focusable', 'false');
      expect(svg).toHaveAttribute('viewBox', '0 0 28 30');
      const head = svg.querySelector('circle[r="10"]') as SVGElement;
      expect(head.style.fill).toContain('var(--comp-card-fastener-pin-color-danger');
      expect(svg.querySelector('[tabindex]')).toBeNull();
    });

    it('draws the pin highlight with its own opacity token', () => {
      const { container } = render(<Card fastener="pin">x</Card>);
      const highlight = container.querySelector('circle[r="3.5"]') as SVGElement;
      expect(highlight.style.fill).toContain('var(--comp-card-fastener-pin-highlight,');
      expect(highlight.style.fillOpacity).toContain(
        'var(--comp-card-fastener-pin-highlightOpacity',
      );
    });

    it('renders fasteners on the plain variant too', () => {
      const { container } = render(<Card fastener="tape">x</Card>);
      expect(container.querySelector('span[aria-hidden="true"]')).not.toBeNull();
    });

    it('pivots a plain card from the top edge only when a fastener is present', () => {
      render(
        <Card fastener="pin" data-testid="pinned">
          x
        </Card>,
      );
      render(<Card data-testid="bare">x</Card>);
      expect(screen.getByTestId('pinned').style.transformOrigin).toBe('50% 0');
      expect(screen.getByTestId('bare').style.transformOrigin).toBe('');
    });

    it('renders no mark by default', () => {
      const { container } = render(<Card variant="sticky">x</Card>);
      expect(container.querySelector('span[aria-hidden="true"]:not([data-card-edge])')).toBeNull();
    });
  });

  describe('interactive', () => {
    beforeEach(() => {
      vi.stubGlobal('PointerEvent', TestPointerEvent);
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('lifts on mouse hover and drops on leave', () => {
      render(
        <Card variant="sticky" interactive data-testid="c">
          x
        </Card>,
      );
      const root = screen.getByTestId('c');
      fireEvent.pointerEnter(root, { pointerType: 'mouse' });
      expect(root.style.transform).toContain('translateY(calc(var(--comp-card-hover-lift');
      expect(root.style.boxShadow).toContain('var(--comp-card-hover-shadow');
      fireEvent.pointerLeave(root, { pointerType: 'mouse' });
      expect(root.style.transform).not.toContain('translateY');
    });

    it('does not lift on touch', () => {
      render(
        <Card variant="sticky" interactive data-testid="c">
          x
        </Card>,
      );
      const root = screen.getByTestId('c');
      fireEvent.pointerEnter(root, { pointerType: 'touch' });
      expect(root.style.transform).not.toContain('translateY');
    });

    it('lifts while focus is inside and keeps it when focus moves between children', () => {
      render(
        <Card variant="lined" interactive data-testid="c">
          <button type="button">a</button>
          <button type="button">b</button>
        </Card>,
      );
      const root = screen.getByTestId('c');
      const [a, b] = screen.getAllByRole('button');
      fireEvent.focus(a as HTMLElement);
      expect(root.style.transform).toContain('translateY');
      fireEvent.blur(a as HTMLElement, { relatedTarget: b });
      expect(root.style.transform).toContain('translateY');
      fireEvent.blur(b as HTMLElement, { relatedTarget: null });
      expect(root.style.transform).not.toContain('translateY');
    });

    it('calls consumer handlers', () => {
      const onPointerEnter = vi.fn();
      const onFocus = vi.fn();
      render(
        <Card variant="sticky" interactive onPointerEnter={onPointerEnter} onFocus={onFocus}>
          <button type="button">a</button>
        </Card>,
      );
      fireEvent.pointerEnter(screen.getByRole('button').parentElement as HTMLElement, {
        pointerType: 'mouse',
      });
      fireEvent.focus(screen.getByRole('button'));
      expect(onPointerEnter).toHaveBeenCalled();
      expect(onFocus).toHaveBeenCalled();
    });

    it('sets a transition, or none under reduced motion', () => {
      const { unmount } = render(
        <Card variant="sticky" interactive data-testid="c">
          x
        </Card>,
      );
      expect(screen.getByTestId('c').style.transition).toContain('var(--comp-card-hover-duration');
      unmount();
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('reduce'),
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      render(
        <Card variant="sticky" interactive data-testid="c">
          x
        </Card>,
      );
      expect(screen.getByTestId('c').style.transition).toBe('none');
    });

    it('drops hover and focus state while interactive is off', () => {
      const ui = (interactive: boolean) => (
        <Card interactive={interactive} data-testid="c">
          <input aria-label="note" />
        </Card>
      );
      const { rerender } = render(ui(true));
      const root = screen.getByTestId('c');
      fireEvent.pointerEnter(root, { pointerType: 'mouse' });
      fireEvent.focus(screen.getByRole('textbox'));
      expect(root.style.transform).toContain('translateY');
      rerender(ui(false));
      fireEvent.pointerLeave(root, { pointerType: 'mouse' });
      fireEvent.blur(screen.getByRole('textbox'));
      rerender(ui(true));
      expect(root.style.transform).not.toContain('translateY');
    });

    it('shows the token focus ring when a tabIndex card itself is focus-visible', () => {
      render(
        <Card variant="sticky" interactive tabIndex={0} data-testid="c">
          <button type="button">a</button>
        </Card>,
      );
      const root = screen.getByTestId('c');
      expect(root.style.outline).toBe('');
      const matches = vi.spyOn(root, 'matches').mockImplementation(() => true);
      fireEvent.focus(root);
      expect(root.style.outline).toContain('var(--comp-card-focus-ring');
      expect(root.style.outlineOffset).not.toBe('');
      expect(root.style.transform).toContain('translateY');
      fireEvent.blur(root);
      expect(root.style.outline).toBe('');
      // A mouse focus that is not focus-visible still lifts but draws no ring.
      matches.mockImplementation(() => false);
      fireEvent.focus(root);
      expect(root.style.outline).toBe('');
      expect(root.style.transform).toContain('translateY');
    });

    it('draws no ring on the card when a descendant has focus', () => {
      render(
        <Card variant="lined" interactive tabIndex={0} data-testid="c">
          <button type="button">a</button>
        </Card>,
      );
      const root = screen.getByTestId('c');
      vi.spyOn(root, 'matches').mockImplementation(() => true);
      fireEvent.focus(screen.getByRole('button'));
      expect(root.style.outline).toBe('');
      expect(root.style.transform).toContain('translateY');
    });

    it('shows the token focus ring on a tabIndex card that is not interactive', () => {
      render(
        <Card variant="sticky" tabIndex={0} data-testid="c">
          x
        </Card>,
      );
      const root = screen.getByTestId('c');
      expect(root.style.outline).toBe('');
      vi.spyOn(root, 'matches').mockImplementation(() => true);
      fireEvent.focus(root);
      expect(root.style.outline).toContain('var(--comp-card-focus-ring');
      // Focus alone never lifts a card that is not interactive.
      expect(root.style.transform).not.toContain('translateY');
      fireEvent.blur(root);
      expect(root.style.outline).toBe('');
    });

    it('shows the ring once a key is pressed on a mouse-focused card', () => {
      const onKeyDown = vi.fn();
      const onKeyUp = vi.fn();
      render(
        <Card tabIndex={0} onKeyDown={onKeyDown} onKeyUp={onKeyUp} data-testid="c">
          <button type="button">a</button>
        </Card>,
      );
      const root = screen.getByTestId('c');
      const matches = vi.spyOn(root, 'matches').mockImplementation(() => false);
      fireEvent.focus(root);
      expect(root.style.outline).toBe('');
      // A key press on a focused descendant never draws the ring on the card.
      matches.mockImplementation(() => true);
      fireEvent.keyDown(screen.getByRole('button'), { key: 'a' });
      expect(root.style.outline).toBe('');
      fireEvent.keyDown(root, { key: 'a' });
      expect(root.style.outline).toContain('var(--comp-card-focus-ring');
      fireEvent.blur(root);
      matches.mockImplementation(() => false);
      fireEvent.focus(root);
      matches.mockImplementation(() => true);
      fireEvent.keyUp(root, { key: 'a' });
      expect(root.style.outline).toContain('var(--comp-card-focus-ring');
      expect(onKeyDown).toHaveBeenCalledTimes(2);
      expect(onKeyUp).toHaveBeenCalledTimes(1);
    });

    it('leaves the outline alone on a card that is neither focusable nor interactive', () => {
      render(<Card data-testid="c">x</Card>);
      expect(screen.getByTestId('c').style.outline).toBe('');
    });

    it('lifts a plain card on mouse hover without changing its box shadow', () => {
      render(
        <Card interactive data-testid="c">
          x
        </Card>,
      );
      const root = screen.getByTestId('c');
      fireEvent.pointerEnter(root, { pointerType: 'mouse' });
      expect(root.style.transform).toContain('translateY(calc(var(--comp-card-hover-lift');
      expect(root.style.boxShadow).toBe('');
    });

    it.each([
      ['plain', false],
      ['sticky', false],
      ['plain', true],
      ['sticky', true],
    ] as const)('passes consumer handlers through (%s, interactive=%s)', (variant, interactive) => {
      const onPointerEnter = vi.fn();
      const onPointerLeave = vi.fn();
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      render(
        <Card
          variant={variant}
          interactive={interactive}
          data-testid="c"
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          onFocus={onFocus}
          onBlur={onBlur}
        >
          <button type="button">a</button>
        </Card>,
      );
      const root = screen.getByTestId('c');
      fireEvent.pointerEnter(root, { pointerType: 'mouse' });
      fireEvent.pointerLeave(root, { pointerType: 'mouse' });
      fireEvent.focus(screen.getByRole('button'));
      fireEvent.blur(screen.getByRole('button'));
      expect(onPointerEnter).toHaveBeenCalledTimes(1);
      expect(onPointerLeave).toHaveBeenCalledTimes(1);
      expect(onFocus).toHaveBeenCalledTimes(1);
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('does nothing without interactive', () => {
      render(
        <Card variant="sticky" data-testid="c">
          <button type="button">a</button>
        </Card>,
      );
      const root = screen.getByTestId('c');
      fireEvent.pointerEnter(root, { pointerType: 'mouse' });
      fireEvent.focus(screen.getByRole('button'));
      expect(root.style.transform).toBe('');
      expect(root.style.transition).toBe('');
    });

    it('gives an unknown variant the plain lift with no box shadow', () => {
      render(
        <Card variant={'foo' as CardVariant} interactive data-testid="c">
          x
        </Card>,
      );
      const root = screen.getByTestId('c');
      fireEvent.pointerEnter(root, { pointerType: 'mouse' });
      expect(root.style.transform).toContain('translateY');
      expect(root.style.boxShadow).toBe('');
    });
  });

  describe('asChild', () => {
    beforeEach(() => {
      vi.stubGlobal('PointerEvent', TestPointerEvent);
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('renders as the slotted link with the sketch surface inside it', () => {
      const { container } = render(
        <Card asChild>
          <a href="/docs/card">
            <h3>Card docs</h3>
          </a>
        </Card>,
      );
      const link = screen.getByRole('link', { name: 'Card docs' });
      expect(link).toHaveAttribute('href', '/docs/card');
      // No wrapper: the link is the card root.
      expect(container.firstElementChild).toBe(link);
      const svg = link.querySelector('svg');
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(link.querySelectorAll('svg path').length).toBeGreaterThan(0);
      expect(link).toHaveStyle({ isolation: 'isolate', textDecoration: 'none' });
      expect(link.querySelector('h3')).not.toBeNull();
    });

    it('forwards the ref to the slotted element', () => {
      let node: HTMLElement | null = null;
      render(
        <Card
          asChild
          ref={(el) => {
            node = el;
          }}
        >
          <a href="/x">x</a>
        </Card>,
      );
      expect(node).toBe(screen.getByRole('link'));
    });

    it('is keyboard-focusable and shows the focus ring only on focus-visible', () => {
      render(
        <Card asChild>
          <a href="/x">x</a>
        </Card>,
      );
      const link = screen.getByRole('link');
      act(() => link.focus());
      expect(document.activeElement).toBe(link);
      const matches = vi.spyOn(link, 'matches').mockImplementation(() => true);
      fireEvent.focus(link);
      expect(link.style.outline).toContain('var(--comp-card-focus-ring');
      expect(link.style.transform).toContain('translateY');
      fireEvent.blur(link);
      expect(link.style.outline).toBe('');
      matches.mockImplementation(() => false);
      fireEvent.focus(link);
      expect(link.style.outline).toBe('');
    });

    it('does not lift on a mouse focus that is not focus-visible', () => {
      render(
        <Card asChild>
          <a href="/x">x</a>
        </Card>,
      );
      const link = screen.getByRole('link');
      vi.spyOn(link, 'matches').mockImplementation(() => false);
      fireEvent.focus(link);
      expect(link.style.transform).toBe('');
      expect(link.style.outline).toBe('');
    });

    it('darkens the plain stroke and lifts on mouse hover', () => {
      render(
        <Card asChild>
          <a href="/x">x</a>
        </Card>,
      );
      const link = screen.getByRole('link');
      const stroke = () => link.querySelector('svg path:last-of-type')?.getAttribute('stroke');
      expect(stroke()).toContain('var(--comp-card-stroke-default');
      fireEvent.pointerEnter(link, { pointerType: 'mouse' });
      expect(stroke()).toContain('var(--comp-card-stroke-hover');
      expect(link.style.transform).toContain('translateY');
      fireEvent.pointerLeave(link, { pointerType: 'mouse' });
      expect(stroke()).toContain('var(--comp-card-stroke-default');
    });

    it('keeps the child handlers and style, and the card decorations, on paper variants', () => {
      // Prevent default so jsdom does not attempt a navigation.
      const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
      render(
        <Card asChild variant="lined" fastener="pin">
          <a href="/x" onClick={onClick} style={{ margin: '0px' }}>
            x
          </a>
        </Card>,
      );
      const link = screen.getByRole('link');
      fireEvent.click(link);
      expect(onClick).toHaveBeenCalled();
      expect(link.style.margin).toBe('0px');
      expect(link.querySelector('[data-card-margin-line]')).not.toBeNull();
      expect(link.querySelector('svg')).not.toBeNull();
      fireEvent.pointerEnter(link, { pointerType: 'mouse' });
      expect(link.style.boxShadow).toContain('var(--comp-card-hover-shadow');
    });
  });

  // The link is the title alone, stretched over the card (GHD-83), like a
  // gh-card whose title holds its link.
  describe('CardLink', () => {
    beforeEach(() => {
      vi.stubGlobal('PointerEvent', TestPointerEvent);
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    function renderTitleLinkCard(variant: CardVariant = 'plain') {
      const result = render(
        <Card variant={variant} data-testid="card">
          <h3>
            <CardLink href="/docs/card">Card docs</CardLink>
          </h3>
          <p>The whole card follows the link.</p>
        </Card>,
      );
      return { ...result, card: screen.getByTestId('card'), link: screen.getByRole('link') };
    }

    it('is the one link, named by its own text, covering the card', () => {
      const { card, link } = renderTitleLinkCard();
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(link).toHaveAccessibleName('Card docs');
      expect(link).toHaveAttribute('href', '/docs/card');
      expect(link).toHaveStyle({ color: 'inherit', textDecoration: 'none' });
      const overlay = link.querySelector('[data-card-link-overlay]');
      expect(overlay).toHaveAttribute('aria-hidden', 'true');
      expect(overlay).toHaveStyle({ position: 'absolute', inset: '0' });
      // The overlay's containing block is the card itself.
      expect(card).toHaveStyle({ position: 'relative' });
    });

    it('lifts the card and darkens its stroke on mouse hover', () => {
      const { card } = renderTitleLinkCard();
      const stroke = () => card.querySelector('svg path:last-of-type')?.getAttribute('stroke');
      fireEvent.pointerEnter(card, { pointerType: 'mouse' });
      expect(card.style.transform).toContain('translateY');
      expect(stroke()).toContain('var(--comp-card-stroke-hover');
      fireEvent.pointerLeave(card, { pointerType: 'mouse' });
      expect(card.style.transform).toBe('');
    });

    it('draws the ring on the card while the link has keyboard focus', () => {
      const { card, link } = renderTitleLinkCard('sticky');
      const matches = vi.spyOn(link, 'matches').mockImplementation(() => true);
      act(() => link.focus());
      expect(card.style.outline).toContain('var(--comp-card-focus-ring');
      expect(card.style.transform).toContain('translateY');
      // The card draws the ring, so the link draws none of its own.
      expect(link.style.outline).toBe('none');
      act(() => link.blur());
      expect(card.style.outline).toBe('');
      matches.mockImplementation(() => false);
      act(() => link.focus());
      expect(card.style.outline).toBe('');
      expect(card.style.transform).toBe('');
    });

    it('shows the ring once a key is pressed on the mouse-focused link', () => {
      const { card, link } = renderTitleLinkCard();
      let focusVisible = false;
      vi.spyOn(link, 'matches').mockImplementation(() => focusVisible);
      act(() => link.focus());
      expect(card.style.outline).toBe('');
      focusVisible = true;
      fireEvent.keyDown(link, { key: 'Tab' });
      expect(card.style.outline).toContain('var(--comp-card-focus-ring');
    });

    // The card may never see the focus (an onFocus that stops propagation):
    // the link drops its own outline only while the card draws the ring.
    it('keeps its own outline until the card draws the ring', () => {
      const { link } = renderTitleLinkCard();
      expect(link.style.outline).toBe('');
      vi.spyOn(link, 'matches').mockImplementation(() => true);
      act(() => link.focus());
      expect(link.style.outline).toBe('none');
      act(() => link.blur());
      expect(link.style.outline).toBe('');
    });

    it('keeps its own outline when its focus event does not reach the card', () => {
      render(
        <Card data-testid="card">
          <CardLink href="/x" onFocus={(event) => event.stopPropagation()}>
            x
          </CardLink>
        </Card>,
      );
      const link = screen.getByRole('link');
      vi.spyOn(link, 'matches').mockImplementation(() => true);
      act(() => link.focus());
      expect(screen.getByTestId('card').style.outline).toBe('');
      expect(link.style.outline).toBe('');
    });

    it('drops the ring when its blur event does not reach the card', () => {
      render(
        <>
          <Card data-testid="card">
            <CardLink href="/x" onBlur={(event) => event.stopPropagation()}>
              x
            </CardLink>
          </Card>
          <button type="button">Next</button>
        </>,
      );
      const card = screen.getByTestId('card');
      const link = screen.getByRole('link');
      vi.spyOn(link, 'matches').mockImplementation(() => true);
      act(() => link.focus());
      expect(card.style.outline).toContain('var(--comp-card-focus-ring');
      act(() => screen.getByRole('button').focus());
      expect(card.style.outline).toBe('');
      expect(card.style.transform).toBe('');
    });

    // A focused element removed from the page gets no blur event.
    it('drops the lift and ring when the focused link is removed', () => {
      const view = (withLink: boolean) => (
        <Card interactive data-testid="card">
          {withLink && <CardLink href="/x">x</CardLink>}
          <p>Body</p>
        </Card>
      );
      const { rerender } = render(view(true));
      const card = screen.getByTestId('card');
      const link = screen.getByRole('link');
      vi.spyOn(link, 'matches').mockImplementation(() => true);
      act(() => link.focus());
      expect(card.style.outline).toContain('var(--comp-card-focus-ring');
      rerender(view(false));
      expect(card.style.outline).toBe('');
      expect(card.style.transform).toBe('');
    });

    it("keeps a focused card's own ring when its link is removed", () => {
      const view = (withLink: boolean) => (
        <Card tabIndex={0} data-testid="card">
          {withLink && <CardLink href="/x">x</CardLink>}
        </Card>
      );
      const { rerender } = render(view(true));
      const card = screen.getByTestId('card');
      vi.spyOn(card, 'matches').mockImplementation(() => true);
      act(() => card.focus());
      expect(card.style.outline).toContain('var(--comp-card-focus-ring');
      rerender(view(false));
      expect(card.style.outline).toContain('var(--comp-card-focus-ring');
    });

    // The overlay is a child of the anchor, which React forbids next to
    // dangerouslySetInnerHTML, so the type leaves the prop out.
    it('does not take dangerouslySetInnerHTML', () => {
      const props: CardLinkProps = {
        href: '/x',
        // @ts-expect-error CardLink renders the overlay as a child.
        dangerouslySetInnerHTML: { __html: 'x' },
      };
      expect(props.href).toBe('/x');
    });

    // Without a card to cover, the overlay would cover the nearest positioned
    // box and take the clicks of whatever else is in it.
    it('does not stretch a CardLink whose href is null', () => {
      const props = { href: null } as unknown as CardLinkProps;
      const { container } = render(
        <Card>
          <CardLink {...props}>x</CardLink>
        </Card>,
      );
      expect(container.querySelector('[data-card-link-overlay]')).toBeNull();
    });

    it('is a plain link outside a Card', () => {
      const { container } = render(<CardLink href="/x">Alone</CardLink>);
      const link = screen.getByRole('link');
      expect(link.style.outline).toBe('');
      expect(container.querySelector('[data-card-link-overlay]')).toBeNull();
      // It keeps the browser's link colour and underline.
      expect(link.style.color).toBe('');
      expect(link.style.textDecoration).toBe('');
    });

    // As for gh-card, a card with two links has no single link to stretch.
    it('stretches neither of two CardLinks in one card', () => {
      const { container } = render(
        <Card data-testid="card">
          <h3>
            <CardLink href="/a">A</CardLink>
          </h3>
          <CardLink href="/b">B</CardLink>
        </Card>,
      );
      expect(container.querySelector('[data-card-link-overlay]')).toBeNull();
      const [first, second] = screen.getAllByRole('link');
      // Plain links, as gh-card leaves two title links: each looks clickable.
      expect((first as HTMLElement).style.textDecoration).toBe('');
      expect((second as HTMLElement).style.color).toBe('');
      vi.spyOn(first as HTMLElement, 'matches').mockImplementation(() => true);
      act(() => (first as HTMLElement).focus());
      expect(screen.getByTestId('card').style.outline).toBe('');
      expect((first as HTMLElement).style.outline).toBe('');
    });

    it('drops the ring when a focused link stops being the sole link', () => {
      const view = (second: boolean) => (
        <Card tabIndex={-1} data-testid="card">
          <h3>
            <CardLink href="/a">A</CardLink>
          </h3>
          {second && <CardLink href="/b">B</CardLink>}
        </Card>
      );
      const { rerender } = render(view(false));
      const card = screen.getByTestId('card');
      const [first] = screen.getAllByRole('link');
      vi.spyOn(first as HTMLElement, 'matches').mockImplementation(() => true);
      act(() => (first as HTMLElement).focus());
      expect(card.style.outline).toContain('var(--comp-card-focus-ring');
      rerender(view(true));
      expect(card.style.outline).toBe('');
      expect((first as HTMLElement).style.outline).toBe('');
    });

    it('does not stretch a CardLink portaled outside its card', () => {
      const elsewhere = document.createElement('div');
      document.body.append(elsewhere);
      render(
        <Card data-testid="card">{createPortal(<CardLink href="/x">x</CardLink>, elsewhere)}</Card>,
      );
      expect(elsewhere.querySelector('[data-card-link-overlay]')).toBeNull();
      const link = screen.getByRole('link');
      // A plain link out there, with the browser's colour and underline.
      expect(link.style.color).toBe('');
      expect(link.style.textDecoration).toBe('');
      vi.spyOn(link, 'matches').mockImplementation(() => true);
      act(() => link.focus());
      expect(screen.getByTestId('card').style.outline).toBe('');
      expect(link.style.outline).toBe('');
      elsewhere.remove();
    });

    it('registers with an asChild card whose root is not a link', () => {
      render(
        <Card asChild data-testid="card">
          <article>
            <h3>
              <CardLink href="/x">x</CardLink>
            </h3>
          </article>
        </Card>,
      );
      const card = screen.getByTestId('card');
      const link = screen.getByRole('link');
      expect(link.querySelector('[data-card-link-overlay]')).not.toBeNull();
      vi.spyOn(link, 'matches').mockImplementation(() => true);
      act(() => link.focus());
      expect(card.style.outline).toContain('var(--comp-card-focus-ring');
      expect(link.style.outline).toBe('none');
    });

    it('stops lifting the card once the link is gone', () => {
      const { card, rerender } = renderTitleLinkCard();
      rerender(
        <Card data-testid="card">
          <h3>Card docs</h3>
        </Card>,
      );
      fireEvent.pointerEnter(card, { pointerType: 'mouse' });
      expect(card.style.transform).toBe('');
    });

    it("calls a paper card's callback ref once, not again on every render", () => {
      const ref = vi.fn();
      const { rerender } = render(<Card variant="sticky" ref={ref} />);
      rerender(<Card variant="sticky" ref={ref} />);
      expect(ref).toHaveBeenCalledTimes(1);
    });

    it('calls a callback ref once, not again on every render', () => {
      const ref = vi.fn();
      const { rerender } = render(
        <Card>
          <CardLink href="/x" ref={ref}>
            x
          </CardLink>
        </Card>,
      );
      rerender(
        <Card>
          <CardLink href="/x" ref={ref}>
            x
          </CardLink>
        </Card>,
      );
      expect(ref).toHaveBeenCalledTimes(1);
    });

    // Focus can arrive before the link registers with its card, and the link
    // draws no outline of its own inside a card.
    it('draws the ring for a link focused as it mounts', () => {
      const matches = vi
        .spyOn(HTMLAnchorElement.prototype, 'matches')
        .mockImplementation(() => true);
      try {
        render(
          <Card data-testid="card">
            <CardLink href="/x" ref={(el) => el?.focus()}>
              x
            </CardLink>
          </Card>,
        );
        expect(screen.getByTestId('card').style.outline).toContain('var(--comp-card-focus-ring');
      } finally {
        matches.mockRestore();
      }
    });

    // As the web component, which stretches only an `<a href>`.
    it('covers nothing and leaves the card still without an href', () => {
      render(
        <Card data-testid="card">
          <h3>
            <CardLink>Soon</CardLink>
          </h3>
        </Card>,
      );
      const card = screen.getByTestId('card');
      expect(card.querySelector('[data-card-link-overlay]')).toBeNull();
      fireEvent.pointerEnter(card, { pointerType: 'mouse' });
      expect(card.style.transform).toBe('');
    });

    it('forwards the ref and props to the anchor', () => {
      let node: HTMLAnchorElement | null = null;
      render(
        <Card>
          <CardLink
            href="/x"
            target="_blank"
            ref={(el) => {
              node = el;
            }}
          >
            x
          </CardLink>
        </Card>,
      );
      expect(node).toBe(screen.getByRole('link'));
      expect(node).toHaveAttribute('target', '_blank');
    });
  });

  describe('switching variant at runtime', () => {
    it('keeps child state, DOM nodes and focus across variants', () => {
      const ui = (variant: CardVariant, fastener: 'none' | 'pin' = 'none') => (
        <Card variant={variant} fastener={fastener} data-testid="c">
          <Counter />
          <input aria-label="note" />
        </Card>
      );
      const { rerender } = render(ui('plain'));
      const root = screen.getByTestId('c');
      fireEvent.click(screen.getByRole('button'));
      const input = screen.getByRole('textbox') as HTMLInputElement;
      input.value = 'draft';
      input.focus();

      for (const [variant, fastener] of [
        ['sticky', 'pin'],
        ['lined', 'none'],
        ['plain', 'pin'],
        ['plain', 'none'],
      ] as const) {
        rerender(ui(variant, fastener));
        expect(screen.getByTestId('c')).toBe(root);
        expect(screen.getByRole('button')).toHaveTextContent('count 1');
        expect(screen.getByRole('textbox')).toBe(input);
        expect(input.value).toBe('draft');
        expect(document.activeElement).toBe(input);
      }
    });
  });

  it.each([12, '12px'])(
    'traces a caller style.borderRadius (%s) instead of the token, like the root and focus ring (GHD-74)',
    (borderRadius) => {
      setForcedSeed(0x5eed);
      try {
        const { container } = render(<Card style={{ borderRadius }}>Body</Card>);
        // The mock ResizeObserver reports 160×48 (src/test/setup.ts).
        const inset = toPx(tokens.sys.border.width.default);
        const expected = roundedRectangle(inset, inset, 160 - 2 * inset, 48 - 2 * inset, 12, {
          fillStyle: 'solid',
          roughness: tokens.comp.card.sketch.roughness,
          bowing: tokens.comp.card.sketch.bowing,
          hachureGap: tokens.sys.sketch.hachureGap,
          hachureAngle: tokens.sys.sketch.hachureAngle,
          seed: 0x5eed,
        });
        const ds = [...container.querySelectorAll('svg path')].map((p) => p.getAttribute('d'));
        expect(ds).toEqual(expect.arrayContaining(expected.strokePaths));
      } finally {
        setForcedSeed(null);
      }
    },
  );
});
