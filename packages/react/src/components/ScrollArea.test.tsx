import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectDecorativeSketchLayer } from '../test/sketch.js';
import { ScrollArea } from './ScrollArea.js';

describe('ScrollArea', () => {
  it('renders its children inside a viewport', () => {
    render(
      <ScrollArea style={{ maxHeight: 120 }}>
        <p>Scrollable body</p>
      </ScrollArea>,
    );
    expect(screen.getByText('Scrollable body')).toBeInTheDocument();
  });

  it('draws a decorative sketch border', () => {
    const { container } = render(<ScrollArea>content</ScrollArea>);
    expectDecorativeSketchLayer(container);
  });

  it('themes the native scrollbar on the viewport', () => {
    render(<ScrollArea>content</ScrollArea>);
    const viewport = screen.getByText('content');
    expect(viewport).toHaveStyle({ scrollbarWidth: 'thin' });
  });

  it('makes the viewport keyboard-focusable so keyboard users can scroll it (GHD-106)', () => {
    render(<ScrollArea>content</ScrollArea>);
    const viewport = screen.getByText('content');
    expect(viewport).toHaveAttribute('tabindex', '0');
  });

  it('scrolls horizontally when orientation is horizontal', () => {
    render(<ScrollArea orientation="horizontal">content</ScrollArea>);
    const viewport = screen.getByText('content');
    expect(viewport).toHaveStyle({ overflowX: 'auto', overflowY: 'hidden' });
  });
});
