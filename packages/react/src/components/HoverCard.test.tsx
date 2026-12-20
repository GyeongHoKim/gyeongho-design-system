import { tokens } from '@ghds/tokens';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toPx } from '../lib/units.js';
import { expectPanelAt, stubBox, stubViewport, TRIGGER_BOX } from '../test/floating.js';
import { HoverCard } from './HoverCard.js';

/** The card the trigger currently points at through `aria-describedby`. */
function describedCard(trigger: HTMLElement): HTMLElement | null {
  return document.getElementById(trigger.getAttribute('aria-describedby') ?? '');
}

describe('HoverCard', () => {
  it('opens on focus and links the trigger via aria-describedby', async () => {
    render(
      <HoverCard trigger={<button type="button">@ghds</button>}>
        <p>A design system.</p>
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: '@ghds' });
    trigger.focus();
    await waitFor(() => expect(trigger).toHaveAttribute('aria-describedby'));
    expect(describedCard(trigger)).toHaveTextContent('A design system.');
  });

  it('opens on hover after the delay', async () => {
    render(
      <HoverCard openDelay={0} trigger={<button type="button">@ghds</button>}>
        <p>A design system.</p>
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: '@ghds' });
    await userEvent.hover(trigger);
    await waitFor(() => expect(trigger).toHaveAttribute('aria-describedby'));
  });

  describe('closing', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

    function renderCard() {
      render(
        <HoverCard openDelay={0} closeDelay={200} trigger={<button type="button">@ghds</button>}>
          <p>A design system.</p>
        </HoverCard>,
      );
      return screen.getByRole('button', { name: '@ghds' });
    }

    it('closes `closeDelay` after the pointer leaves the trigger', () => {
      const trigger = renderCard();
      fireEvent.mouseEnter(trigger);
      advance(0);
      fireEvent.mouseLeave(trigger);
      advance(199);
      expect(screen.getByText('A design system.')).toBeVisible();
      advance(1);
      expect(screen.getByText('A design system.')).not.toBeVisible();
      expect(trigger).not.toHaveAttribute('aria-describedby');
    });

    it('stays open while the pointer moves from the trigger onto the card', () => {
      const trigger = renderCard();
      fireEvent.mouseEnter(trigger);
      advance(0);
      const card = describedCard(trigger);
      if (!card) throw new Error('the card did not open');
      fireEvent.mouseLeave(trigger);
      fireEvent.mouseEnter(card);
      advance(1000);
      expect(screen.getByText('A design system.')).toBeVisible();

      fireEvent.mouseLeave(card);
      advance(200);
      expect(screen.getByText('A design system.')).not.toBeVisible();
    });

    it('closes `closeDelay` after the trigger loses focus', () => {
      const trigger = renderCard();
      fireEvent.focus(trigger);
      expect(screen.getByText('A design system.')).toBeVisible();
      fireEvent.blur(trigger);
      advance(199);
      expect(screen.getByText('A design system.')).toBeVisible();
      advance(1);
      expect(screen.getByText('A design system.')).not.toBeVisible();
    });
  });

  it("calls the trigger's own handlers and keeps its ref", () => {
    const handlers = {
      onMouseEnter: vi.fn(),
      onMouseLeave: vi.fn(),
      onFocus: vi.fn(),
      onBlur: vi.fn(),
    };
    const ref = createRef<HTMLButtonElement>();
    render(
      <HoverCard
        trigger={
          <button type="button" ref={ref} {...handlers}>
            @ghds
          </button>
        }
      >
        <p>A design system.</p>
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: '@ghds' });
    expect(ref.current).toBe(trigger);

    fireEvent.mouseEnter(trigger);
    fireEvent.mouseLeave(trigger);
    fireEvent.focus(trigger);
    fireEvent.blur(trigger);
    for (const handler of Object.values(handlers)) {
      expect(handler).toHaveBeenCalledTimes(1);
    }
  });

  it("keeps the trigger's own aria-describedby while closed", () => {
    render(
      <>
        <HoverCard
          closeDelay={0}
          trigger={
            <button type="button" aria-describedby="hint">
              @ghds
            </button>
          }
        >
          <p>A design system.</p>
        </HoverCard>
        <p id="hint">Opens the profile</p>
      </>,
    );
    const trigger = screen.getByRole('button', { name: '@ghds' });
    expect(trigger).toHaveAttribute('aria-describedby', 'hint');
    fireEvent.focus(trigger);
    expect(describedCard(trigger)).toHaveTextContent('A design system.');
  });

  it('sizes the card from the comp.hoverCard.minWidth token', () => {
    render(
      <HoverCard trigger={<button type="button">@ghds</button>}>
        <p>A design system.</p>
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: '@ghds' });
    fireEvent.focus(trigger);
    expect(describedCard(trigger)?.style.minWidth).toBe(tokens.comp.hoverCard.minWidth);
  });

  describe('placement', () => {
    beforeEach(stubViewport);
    afterEach(() => vi.restoreAllMocks());

    it('centres the card below the trigger, comp.hoverCard.offset away', async () => {
      render(
        <HoverCard trigger={<button type="button">@ghds</button>}>
          <p>A design system.</p>
        </HoverCard>,
      );
      const trigger = screen.getByRole('button', { name: '@ghds' });
      stubBox(trigger, TRIGGER_BOX);
      fireEvent.focus(trigger);
      const card = await waitFor(() => describedCard(trigger) ?? expect.fail('card not open'));
      const { x, y, width, height } = TRIGGER_BOX;
      await expectPanelAt(card, x + width / 2, y + height + toPx(tokens.comp.hoverCard.offset));
    });
  });

  it('stacks the card on the comp.hoverCard.zIndex layer', async () => {
    render(
      <HoverCard trigger={<button type="button">@ghds</button>}>
        <p>A design system.</p>
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: '@ghds' });
    trigger.focus();
    await waitFor(() => expect(trigger).toHaveAttribute('aria-describedby'));
    const card = document.getElementById(trigger.getAttribute('aria-describedby') ?? '');
    expect(card?.style.zIndex).toBe(String(tokens.comp.hoverCard.zIndex));
  });
});
