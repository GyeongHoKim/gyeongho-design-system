import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetScrollViewDouble, scrollView } from '../test/scrollViewDouble.js';
import { cssColor, fireLayoutAll, lightTheme, renderWithTheme } from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import {
  Carousel,
  CarouselContent,
  CarouselIndicators,
  CarouselItem,
  CarouselNext,
  type CarouselOrientation,
  CarouselPrevious,
} from './Carousel.js';

vi.mock('react-native', async (importOriginal) => {
  const { withScrollViewDouble } = await import('../test/scrollViewDouble.js');
  return withScrollViewDouble(await importOriginal());
});

afterEach(() => {
  resetScrollViewDouble();
});

function Basic({ orientation }: { orientation?: CarouselOrientation }) {
  return (
    <Carousel orientation={orientation} testID="carousel">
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
      <CarouselIndicators testID="dots" />
    </Carousel>
  );
}

const previous = () => screen.getByRole('button', { name: 'Previous slide' });
const next = () => screen.getByRole('button', { name: 'Next slide' });

describe('Carousel', () => {
  it('renders its slides', () => {
    renderWithTheme(<Basic />);
    expect(screen.getByText('Slide one')).toBeInTheDocument();
    expect(screen.getByText('Slide two')).toBeInTheDocument();
    expect(screen.getByText('Slide three')).toBeInTheDocument();
  });

  it('exposes labelled previous/next controls', () => {
    renderWithTheme(<Basic />);
    expect(previous()).toBeInTheDocument();
    expect(next()).toBeInTheDocument();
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

  it('disables the previous control at the start', () => {
    renderWithTheme(<Basic />);
    // No scroll has occurred, so there is nothing before the first slide.
    expect(previous()).toHaveAttribute('aria-disabled', 'true');
  });

  it('throws when a sub-component is used outside a Carousel', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<CarouselNext />)).toThrow(/inside a <Carousel>/);
    spy.mockRestore();
  });
});

describe('Carousel navigation', () => {
  const VIEWPORT = 300;
  const CONTENT = 900;

  // Three slides of one viewport each, measured along the scroll axis.
  const renderMeasured = (orientation: CarouselOrientation = 'horizontal') => {
    renderWithTheme(<Basic orientation={orientation} />);
    const horizontal = orientation === 'horizontal';
    fireLayoutAll(screen.getByTestId('carousel'), {
      width: horizontal ? VIEWPORT : 200,
      height: horizontal ? 200 : VIEWPORT,
    });
    act(() => {
      if (horizontal) {
        scrollView.onContentSizeChange?.(CONTENT, 200);
      } else {
        scrollView.onContentSizeChange?.(200, CONTENT);
      }
    });
  };

  const scrollToOffset = (offset: number, orientation: CarouselOrientation = 'horizontal') => {
    const horizontal = orientation === 'horizontal';
    act(() => {
      scrollView.onScroll?.({
        nativeEvent: {
          contentOffset: horizontal ? { x: offset, y: 0 } : { x: 0, y: offset },
          contentSize: horizontal
            ? { width: CONTENT, height: 200 }
            : { width: 200, height: CONTENT },
          layoutMeasurement: horizontal
            ? { width: VIEWPORT, height: 200 }
            : { width: 200, height: VIEWPORT },
        },
      });
    });
  };

  const dotColors = () => {
    const active = cssColor(lightTheme.colors.carouselIndicatorActive);
    const idle = cssColor(lightTheme.colors.carouselIndicatorDefault);
    return Array.from(screen.getByTestId('dots').querySelectorAll('*'))
      .map((dot) => getComputedStyle(dot).backgroundColor)
      .filter((color) => color === active || color === idle)
      .map((color) => (color === active ? 'active' : 'idle'));
  };

  it('enables Next and keeps Previous disabled on the first slide', () => {
    renderMeasured();
    expect(next()).not.toHaveAttribute('aria-disabled');
    expect(previous()).toHaveAttribute('aria-disabled', 'true');
  });

  it('scrolls one viewport forward on Next', () => {
    renderMeasured();
    fireEvent.click(next());
    expect(scrollView.scrollTo).toHaveBeenCalledWith({ x: VIEWPORT, animated: true });
  });

  it('disables Next and enables Previous on the last slide', () => {
    renderMeasured();
    scrollToOffset(CONTENT - VIEWPORT);
    expect(next()).toHaveAttribute('aria-disabled', 'true');
    expect(previous()).not.toHaveAttribute('aria-disabled');
    fireEvent.click(previous());
    expect(scrollView.scrollTo).toHaveBeenCalledWith({ x: VIEWPORT, animated: true });
  });

  it('scrolls along y when vertical', () => {
    renderMeasured('vertical');
    fireEvent.click(next());
    expect(scrollView.scrollTo).toHaveBeenCalledWith({ y: VIEWPORT, animated: true });
  });

  it('shows one dot per slide and marks the one in view', () => {
    renderMeasured();
    expect(dotColors()).toEqual(['active', 'idle', 'idle']);
    scrollToOffset(CONTENT - VIEWPORT);
    expect(dotColors()).toEqual(['idle', 'idle', 'active']);
  });

  it('shows no dots before the track is measured', () => {
    renderWithTheme(<Basic />);
    expect(screen.queryByTestId('dots')).toBeNull();
  });
});
