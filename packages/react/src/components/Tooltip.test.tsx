import { tokens } from '@ghds/tokens';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toPx } from '../lib/units.js';
import { expectPanelAt, stubBox, stubViewport, TRIGGER_BOX } from '../test/floating.js';
import { Tooltip } from './Tooltip.js';

describe('Tooltip', () => {
  it('renders its trigger', () => {
    render(
      <Tooltip content="More info">
        <button type="button">Help</button>
      </Tooltip>,
    );
    expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
  });

  it('shows on focus and links the trigger via aria-describedby', () => {
    render(
      <Tooltip content="More info">
        <button type="button">Help</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Help' });
    fireEvent.focus(trigger);
    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveTextContent('More info');
    expect(trigger).toHaveAttribute('aria-describedby', tip.id);
  });

  it('hides on blur', () => {
    render(
      <Tooltip content="More info">
        <button type="button">Help</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Help' });
    fireEvent.focus(trigger);
    expect(screen.getByRole('tooltip')).toBeVisible();
    fireEvent.blur(trigger);
    // Bubble is always mounted but display:none when closed, so it drops out of
    // the accessibility tree (getByRole excludes hidden nodes).
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('hides on Escape', () => {
    render(
      <Tooltip content="More info">
        <button type="button">Help</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Help' });
    fireEvent.focus(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  describe('on hover', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

    it('shows after `delay`, not before', () => {
      render(
        <Tooltip content="More info" delay={300}>
          <button type="button">Help</button>
        </Tooltip>,
      );
      fireEvent.mouseEnter(screen.getByRole('button', { name: 'Help' }));
      advance(299);
      expect(screen.queryByRole('tooltip')).toBeNull();
      advance(1);
      expect(screen.getByRole('tooltip')).toHaveTextContent('More info');
    });

    it('hides on mouse leave', () => {
      render(
        <Tooltip content="More info" delay={0}>
          <button type="button">Help</button>
        </Tooltip>,
      );
      const trigger = screen.getByRole('button', { name: 'Help' });
      fireEvent.mouseEnter(trigger);
      advance(0);
      expect(screen.getByRole('tooltip')).toBeVisible();
      fireEvent.mouseLeave(trigger);
      expect(screen.queryByRole('tooltip')).toBeNull();
    });

    it('stays open on mouse leave while the trigger has focus', () => {
      render(
        <Tooltip content="More info">
          <button type="button">Help</button>
        </Tooltip>,
      );
      const trigger = screen.getByRole('button', { name: 'Help' });
      fireEvent.mouseEnter(trigger);
      fireEvent.focus(trigger);
      fireEvent.mouseLeave(trigger);
      advance(1000);
      expect(screen.getByRole('tooltip')).toBeVisible();
    });
  });

  it("calls the trigger's own handlers and keeps its ref", () => {
    const handlers = {
      onMouseEnter: vi.fn(),
      onMouseLeave: vi.fn(),
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      onKeyDown: vi.fn(),
    };
    const ref = createRef<HTMLButtonElement>();
    render(
      <Tooltip content="More info">
        <button type="button" ref={ref} {...handlers}>
          Help
        </button>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Help' });
    expect(ref.current).toBe(trigger);

    fireEvent.mouseEnter(trigger);
    fireEvent.mouseLeave(trigger);
    fireEvent.focus(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    fireEvent.blur(trigger);
    for (const handler of Object.values(handlers)) {
      expect(handler).toHaveBeenCalledTimes(1);
    }
  });

  it("keeps the trigger's own aria-describedby while closed", () => {
    render(
      <>
        <Tooltip content="More info">
          <button type="button" aria-describedby="hint">
            Help
          </button>
        </Tooltip>
        <p id="hint">Opens the help panel</p>
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Help' });
    expect(trigger).toHaveAttribute('aria-describedby', 'hint');
    fireEvent.focus(trigger);
    expect(trigger).toHaveAttribute('aria-describedby', screen.getByRole('tooltip').id);
    fireEvent.blur(trigger);
    expect(trigger).toHaveAttribute('aria-describedby', 'hint');
  });

  describe('placement', () => {
    beforeEach(stubViewport);
    afterEach(() => vi.restoreAllMocks());

    it('centres the bubble above the trigger, comp.tooltip.offset away', async () => {
      render(
        <Tooltip content="More info">
          <button type="button">Help</button>
        </Tooltip>,
      );
      const trigger = screen.getByRole('button', { name: 'Help' });
      stubBox(trigger, TRIGGER_BOX);
      fireEvent.focus(trigger);
      const { x, y, width } = TRIGGER_BOX;
      await expectPanelAt(
        screen.getByRole('tooltip'),
        x + width / 2,
        y - toPx(tokens.comp.tooltip.offset),
      );
    });
  });
});
