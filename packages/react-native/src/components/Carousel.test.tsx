import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from './Carousel.js';

function Basic() {
  return (
    <Carousel testID="carousel">
      <CarouselContent>
        <CarouselItem>
          <Text>Slide one</Text>
        </CarouselItem>
        <CarouselItem>
          <Text>Slide two</Text>
        </CarouselItem>
        <CarouselItem>
          <Text>Slide three</Text>
        </CarouselItem>
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  );
}

describe('Carousel', () => {
  it('renders its slides', () => {
    renderWithTheme(<Basic />);
    expect(screen.getByText('Slide one')).toBeInTheDocument();
    expect(screen.getByText('Slide two')).toBeInTheDocument();
    expect(screen.getByText('Slide three')).toBeInTheDocument();
  });

  it('exposes labelled previous/next controls', () => {
    renderWithTheme(<Basic />);
    expect(screen.getByLabelText('Previous slide')).toBeInTheDocument();
    expect(screen.getByLabelText('Next slide')).toBeInTheDocument();
  });

  it('follows the APG carousel pattern: a region of slide groups (GHD-106)', () => {
    renderWithTheme(<Basic />);
    const root = screen.getByTestId('carousel');
    // Unnamed: a group (a <section role="region"> must be named).
    expect(root).toHaveAttribute('role', 'group');
    expect(root).toHaveAttribute('aria-roledescription', 'carousel');
    // `adjustable` maps to role="slider", which needs a value and must not contain buttons.
    expect(root).not.toHaveAttribute('role', 'slider');
    const slides = screen
      .getAllByRole('group')
      .filter((el) => el.getAttribute('aria-roledescription') === 'slide');
    expect(slides).toHaveLength(3);
    for (const slide of slides) {
      expect(slide).toHaveAttribute('aria-roledescription', 'slide');
    }
  });

  it('is a named region when given a label', () => {
    renderWithTheme(
      <Carousel accessibilityLabel="Featured" testID="named">
        <CarouselContent>
          <CarouselItem>
            <Text>Slide</Text>
          </CarouselItem>
        </CarouselContent>
      </Carousel>,
    );
    expect(screen.getByRole('region', { name: 'Featured' })).toBe(screen.getByTestId('named'));
  });

  it('makes the scroll track a keyboard tab stop (GHD-106)', () => {
    renderWithTheme(<Basic />);
    const track = screen.getByText('Slide one').closest('[tabindex="0"]');
    expect(track).not.toBeNull();
    expect(track).not.toBe(screen.getByTestId('carousel'));
  });

  it('exposes a testID handle on the region', () => {
    renderWithTheme(<Basic />);
    expect(screen.getByTestId('carousel')).toBeInTheDocument();
  });

  it('disables the previous control at the start', () => {
    renderWithTheme(<Basic />);
    // No scroll has occurred, so there is nothing before the first slide.
    expect(screen.getByLabelText('Previous slide')).toHaveAttribute('aria-disabled', 'true');
  });

  it('renders vertical orientation without error', () => {
    renderWithTheme(
      <Carousel orientation="vertical" testID="vertical">
        <CarouselContent>
          <CarouselItem>
            <Text>Top</Text>
          </CarouselItem>
          <CarouselItem>
            <Text>Bottom</Text>
          </CarouselItem>
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>,
    );
    expect(screen.getByTestId('vertical')).toBeInTheDocument();
    expect(screen.getByText('Top')).toBeInTheDocument();
  });

  it('throws when a sub-component is used outside a Carousel', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<CarouselNext />)).toThrow(/inside a <Carousel>/);
    spy.mockRestore();
  });
});
