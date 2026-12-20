import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { expectDecorativeSketchLayer, sketchPaints } from '../test/sketch.js';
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

  it('draws a decorative sketch track in its own stacking context', () => {
    const { container } = render(<Switch label="Notifications" />);
    expectDecorativeSketchLayer(container);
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
    /** Every colour the thumb, the second sketch over the track, is painted in. */
    const thumbColors = (container: HTMLElement): Set<string> => {
      const svgs = container.querySelectorAll('svg');
      expect(svgs).toHaveLength(2);
      const { fills, strokes } = sketchPaints(svgs[1] as SVGSVGElement);
      return new Set([...fills, ...strokes]);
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
    expect(sketchPaints(container).fills).not.toContain(hover);
    await user.hover(screen.getByRole('switch', { name: 'Notifications' }));
    expect(sketchPaints(container).fills).toContain(hover);
    await user.unhover(screen.getByRole('switch', { name: 'Notifications' }));
    expect(sketchPaints(container).fills).not.toContain(hover);
  });

  describe('track fill', () => {
    const c = cssVars.comp.switch.bg;
    /** The colours of the track, the first sketch in the switch. */
    const trackFills = (container: HTMLElement): Set<string> =>
      sketchPaints(container.querySelector('svg') as SVGSVGElement).fills;

    it.each([
      ['off', {}, c.off.default],
      ['on', { defaultChecked: true }, c.on.default],
      ['off and disabled', { disabled: true }, c.off.disabled],
      ['on and disabled', { defaultChecked: true, disabled: true }, c.on.disabled],
    ])('uses its token while %s', (_state, props, fill) => {
      const { container } = render(<Switch label="Notifications" {...props} />);
      expect(trackFills(container)).toEqual(new Set([fill]));
    });

    it('keeps the off and disabled fills while hovered', async () => {
      const user = userEvent.setup();
      const off = render(<Switch label="Off" />);
      await user.hover(screen.getByRole('switch', { name: 'Off' }));
      expect(trackFills(off.container)).toEqual(new Set([c.off.default]));

      const disabled = render(<Switch label="Locked" defaultChecked disabled />);
      await user.hover(screen.getByRole('switch', { name: 'Locked' }));
      expect(trackFills(disabled.container)).toEqual(new Set([c.on.disabled]));
    });
  });
});
