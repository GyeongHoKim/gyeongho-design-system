import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectDecorativeSketchLayer } from '../test/sketch.js';
import { Kbd } from './Kbd.js';

describe('Kbd', () => {
  it('renders a <kbd> element with its content', () => {
    render(<Kbd>Ctrl</Kbd>);
    const el = screen.getByText('Ctrl');
    expect(el.closest('kbd')).not.toBeNull();
  });

  it('draws a decorative sketch surface in its own stacking context', () => {
    const { container } = render(<Kbd>K</Kbd>);
    expectDecorativeSketchLayer(container);
  });
});
