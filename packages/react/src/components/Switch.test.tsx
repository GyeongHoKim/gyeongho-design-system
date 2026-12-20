import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { sketchPaints } from '../test/sketchPaints.js';
import { Switch } from './Switch.js';

describe('Switch', () => {
  it('associates the label with the input', () => {
    render(<Switch label="Notifications" />);
    expect(screen.getByLabelText('Notifications')).toBeInTheDocument();
  });

  it('exposes the switch role with aria-checked', () => {
    render(<Switch label="Notifications" />);
    const field = screen.getByRole('switch', { name: 'Notifications' });
    expect(field).toHaveAttribute('aria-checked', 'false');
  });

  it('renders a decorative sketch track', () => {
    const { container } = render(<Switch label="Notifications" />);
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('isolates the sketch layer in its own stacking context', () => {
    // Regression (GHD-44): the sketch surface paints at `z-index: -1` and must
    // stay scoped to the control, or an opaque-background ancestor paints over it.
    const { container } = render(<Switch label="Notifications" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.parentElement).toHaveStyle({ isolation: 'isolate' });
  });

  it('toggles uncontrolled via click, updating aria-checked', async () => {
    const user = userEvent.setup();
    render(<Switch label="Notifications" />);
    const field = screen.getByRole('switch', { name: 'Notifications' });
    await user.click(field);
    expect(field).toHaveAttribute('aria-checked', 'true');
  });

  it('is keyboard operable via Space', async () => {
    const user = userEvent.setup();
    render(<Switch label="Notifications" />);
    await user.tab();
    const field = screen.getByRole('switch', { name: 'Notifications' });
    expect(field).toHaveFocus();
    await user.keyboard(' ');
    expect(field).toHaveAttribute('aria-checked', 'true');
  });

  it('disables the field', () => {
    render(<Switch label="Notifications" disabled />);
    expect(screen.getByRole('switch', { name: 'Notifications' })).toBeDisabled();
  });

  // GHD-98: a white thumb on the light-grey off track measured ~1.1:1. The thumb
  // colour follows the state, like the track, so each pairing keeps 3:1.
  describe('thumb colour (GHD-98)', () => {
    const thumbColors = (container: HTMLElement): Set<string | null> => {
      const svgs = container.querySelectorAll('svg');
      expect(svgs.length).toBe(2);
      const thumb = svgs[1] as SVGSVGElement;
      return new Set(
        Array.from(thumb.querySelectorAll('path')).flatMap((p) =>
          [p.getAttribute('fill'), p.getAttribute('stroke')].filter((v) => v !== 'none'),
        ),
      );
    };

    it('uses the default thumb token while off', () => {
      const { container } = render(<Switch label="Notifications" />);
      expect(thumbColors(container)).toEqual(new Set([cssVars.comp.switch.thumb.color.default]));
    });

    it('uses the checked thumb token while on', () => {
      const { container } = render(<Switch label="Notifications" defaultChecked />);
      expect(thumbColors(container)).toEqual(new Set([cssVars.comp.switch.thumb.color.checked]));
    });

    it('uses the disabled thumb token when disabled, on or off', () => {
      const off = render(<Switch label="Off" disabled />);
      expect(thumbColors(off.container)).toEqual(
        new Set([cssVars.comp.switch.thumb.color.disabled]),
      );
      const on = render(<Switch label="On" disabled defaultChecked />);
      expect(thumbColors(on.container)).toEqual(
        new Set([cssVars.comp.switch.thumb.color.disabled]),
      );
    });
  });

  it('fills the on track with the hover token while hovered', async () => {
    const user = userEvent.setup();
    const { container } = render(<Switch label="Notifications" defaultChecked />);
    const { hover } = cssVars.comp.switch.bg.on;
    expect(sketchPaints(container, 'fill')).not.toContain(hover);
    await user.hover(screen.getByRole('switch', { name: 'Notifications' }));
    expect(sketchPaints(container, 'fill')).toContain(hover);
    await user.unhover(screen.getByRole('switch', { name: 'Notifications' }));
    expect(sketchPaints(container, 'fill')).not.toContain(hover);
  });
});
