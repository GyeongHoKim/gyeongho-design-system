import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { sketchPaints } from '../test/sketchPaints.js';
import { Bubble } from './Bubble.js';

describe('Bubble', () => {
  it('renders its message content', () => {
    render(<Bubble>Hello there</Bubble>);
    expect(screen.getByText('Hello there')).toBeInTheDocument();
  });

  it('paints a decorative sketch surface with a fill', () => {
    const { container } = render(<Bubble>hi</Bubble>);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it.each(['received', 'sent'] as const)('fills a %s bubble with its own token', (variant) => {
    const other = variant === 'sent' ? 'received' : 'sent';
    const { container } = render(<Bubble variant={variant}>hi</Bubble>);
    expect(sketchPaints(container, 'fill')).toContain(cssVars.comp.bubble.bg[variant]);
    expect(sketchPaints(container, 'fill')).not.toContain(cssVars.comp.bubble.bg[other]);
  });

  it('forwards arbitrary props to the root element', () => {
    render(<Bubble aria-label="msg">x</Bubble>);
    expect(screen.getByLabelText('msg')).toBeInTheDocument();
  });
});
