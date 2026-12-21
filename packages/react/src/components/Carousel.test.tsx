import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselProps,
} from './Carousel.js';

function Basic({ controls, ...props }: Omit<CarouselProps, 'children'> & { controls?: ReactNode }) {
  return (
    <Carousel {...props}>
      <CarouselContent data-testid="track">
        <CarouselItem>Slide 1</CarouselItem>
        <CarouselItem>Slide 2</CarouselItem>
        <CarouselItem>Slide 3</CarouselItem>
      </CarouselContent>
      {controls ?? (
        <>
          <CarouselPrevious />
          <CarouselNext />
        </>
      )}
    </Carousel>
  );
}

function Slides({ count }: { count: number }) {
  const names = Array.from({ length: count }, (_, i) => `Slide ${i + 1}`);
  return (
    <Carousel>
      <CarouselContent data-testid="track">
        {names.map((name) => (
          <CarouselItem key={name}>{name}</CarouselItem>
        ))}
      </CarouselContent>
      <CarouselNext />
    </Carousel>
  );
}

const VIEWPORT = 300;

/** Gives the track a layout jsdom can't compute. */
function layOutTrack({ offset, overflow }: { offset: number; overflow: number }) {
  const track = screen.getByTestId('track');
  for (const [name, value] of Object.entries({
    clientWidth: VIEWPORT,
    clientHeight: VIEWPORT,
    scrollWidth: VIEWPORT + overflow,
    scrollHeight: VIEWPORT + overflow,
    scrollLeft: offset,
    scrollTop: offset,
  })) {
    Object.defineProperty(track, name, { configurable: true, value });
  }
  return track;
}

/** Lays out the track, then tells the carousel it scrolled. */
function scrollTrack(layout: { offset: number; overflow: number }) {
  const track = layOutTrack(layout);
  fireEvent.scroll(track);
  return track;
}

describe('Carousel', () => {
  it('makes the scroll track keyboard-focusable (GHD-106)', () => {
    render(<Basic />);
    expect(screen.getByTestId('track')).toHaveAttribute('tabindex', '0');
  });

  it('renders a carousel region with its slides', () => {
    render(<Basic />);
    const region = screen.getByRole('region');
    expect(region).toHaveAttribute('aria-roledescription', 'carousel');
    expect(screen.getByText('Slide 1')).toBeInTheDocument();
    expect(screen.getByText('Slide 3')).toBeInTheDocument();
  });

  it('exposes each slide as a group', () => {
    render(<Basic />);
    const slides = screen.getAllByRole('group');
    expect(slides).toHaveLength(3);
    expect(slides[0]).toHaveAttribute('aria-roledescription', 'slide');
  });

  it('renders labelled previous/next controls', () => {
    render(<Basic />);
    expect(screen.getByRole('button', { name: 'Previous slide' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next slide' })).toBeInTheDocument();
  });

  it('disables Previous at the start (nothing scrolled yet)', () => {
    render(<Basic />);
    expect(screen.getByRole('button', { name: 'Previous slide' })).toBeDisabled();
  });

  it('enables Next when slides added after mount overflow the track', async () => {
    const { rerender } = render(<Slides count={1} />);
    const next = screen.getByRole('button', { name: 'Next slide' });
    expect(next).toBeDisabled();

    layOutTrack({ offset: 0, overflow: 600 });
    rerender(<Slides count={3} />);
    await waitFor(() => expect(next).toBeEnabled());
  });

  it('throws when a subcomponent is used outside a Carousel', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<CarouselNext />)).toThrow(/inside a <Carousel>/);
    spy.mockRestore();
  });

  describe('scrolling', () => {
    const scrollBy = vi.fn();

    beforeEach(() => {
      scrollBy.mockClear();
      HTMLElement.prototype.scrollBy = scrollBy;
    });

    // jsdom has no scrollBy of its own; deleting the stub leaves the prototype as it was.
    afterEach(() => {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollBy');
    });

    it('scrolls one viewport with ArrowLeft and ArrowRight', async () => {
      render(<Basic />);
      scrollTrack({ offset: 0, overflow: 600 });
      screen.getByTestId('track').focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(scrollBy).toHaveBeenLastCalledWith({ left: VIEWPORT, behavior: 'smooth' });
      await userEvent.keyboard('{ArrowLeft}');
      expect(scrollBy).toHaveBeenLastCalledWith({ left: -VIEWPORT, behavior: 'smooth' });
    });

    it('scrolls vertically with ArrowUp and ArrowDown', async () => {
      render(<Basic orientation="vertical" />);
      scrollTrack({ offset: 0, overflow: 600 });
      screen.getByTestId('track').focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(scrollBy).toHaveBeenLastCalledWith({ top: VIEWPORT, behavior: 'smooth' });
      await userEvent.keyboard('{ArrowUp}');
      expect(scrollBy).toHaveBeenLastCalledWith({ top: -VIEWPORT, behavior: 'smooth' });
      await userEvent.keyboard('{ArrowRight}');
      expect(scrollBy).toHaveBeenCalledTimes(2);
    });

    it('scrolls with the Next and Previous buttons', async () => {
      render(<Basic />);
      scrollTrack({ offset: 300, overflow: 600 });
      await userEvent.click(screen.getByRole('button', { name: 'Next slide' }));
      expect(scrollBy).toHaveBeenLastCalledWith({ left: VIEWPORT, behavior: 'smooth' });
      await userEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
      expect(scrollBy).toHaveBeenLastCalledWith({ left: -VIEWPORT, behavior: 'smooth' });
    });

    it('enables Next and Previous only when there is room to scroll that way', () => {
      render(<Basic />);
      const previous = screen.getByRole('button', { name: 'Previous slide' });
      const next = screen.getByRole('button', { name: 'Next slide' });

      scrollTrack({ offset: 0, overflow: 600 });
      expect(previous).toBeDisabled();
      expect(next).toBeEnabled();

      scrollTrack({ offset: 300, overflow: 600 });
      expect(previous).toBeEnabled();
      expect(next).toBeEnabled();

      scrollTrack({ offset: 600, overflow: 600 });
      expect(previous).toBeEnabled();
      expect(next).toBeDisabled();
    });

    it("scrolls and still calls the consumer's onKeyDown and onClick", async () => {
      const onKeyDown = vi.fn();
      const onPrevious = vi.fn();
      const onNext = vi.fn();
      render(
        <Basic
          onKeyDown={onKeyDown}
          controls={
            <>
              <CarouselPrevious onClick={onPrevious} />
              <CarouselNext onClick={onNext} />
            </>
          }
        />,
      );
      scrollTrack({ offset: 300, overflow: 600 });
      screen.getByTestId('track').focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: 'ArrowRight' }));
      await userEvent.click(screen.getByRole('button', { name: 'Next slide' }));
      await userEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
      expect(onNext).toHaveBeenCalledTimes(1);
      expect(onPrevious).toHaveBeenCalledTimes(1);
      expect(scrollBy).toHaveBeenCalledTimes(3);
    });
  });
});
