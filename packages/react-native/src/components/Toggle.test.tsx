import { lightTokens } from '@ghds/tokens/rn';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { darkTheme, renderWithTheme } from '../test-utils.js';
import { lightTheme } from '../theme/theme.js';
import { Icon } from './Icon.js';
import { Toggle } from './Toggle.js';

describe('Toggle', () => {
  it('renders unpressed with the button role', () => {
    renderWithTheme(<Toggle label="Bold" />);
    const btn = screen.getByRole('button', { name: 'Bold' });
    expect(btn).toHaveAttribute('aria-pressed', 'false');
  });

  it('toggles uncontrolled via press', () => {
    renderWithTheme(<Toggle label="Bold" />);
    const btn = screen.getByRole('button', { name: 'Bold' });
    fireEvent.click(btn);
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls onPressedChange with the next value', () => {
    const onPressedChange = vi.fn();
    renderWithTheme(<Toggle label="Bold" onPressedChange={onPressedChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(onPressedChange).toHaveBeenCalledWith(true);
  });

  it('does not toggle when disabled', () => {
    const onPressedChange = vi.fn();
    renderWithTheme(<Toggle label="Bold" disabled onPressedChange={onPressedChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it('reflects a controlled pressed prop in dark theme', () => {
    const onPressedChange = vi.fn();
    renderWithTheme(<Toggle label="Bold" pressed onPressedChange={onPressedChange} />, darkTheme);
    const btn = screen.getByRole('button', { name: 'Bold' });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(btn);
    // Parent didn't update `pressed`, so the rendered state stays on.
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(onPressedChange).toHaveBeenCalledWith(false);
  });

  /** Stroke colour of every path in the icon rendered with `testID`. */
  function iconStrokes(testID: string): (string | null)[] {
    return Array.from(screen.getByTestId(testID).querySelectorAll('path')).map((p) =>
      p.getAttribute('stroke'),
    );
  }

  // A leading Icon follows the label colour, as `currentColor` does on the web
  // components. Otherwise the default dark icon sat on the solid primary fill
  // of a pressed toggle at about 1.3:1 contrast (GHD-96).
  it('draws a leading icon in the label colour for each state', () => {
    renderWithTheme(
      <>
        <Toggle label="On" pressed>
          <Icon name="star" testID="ico-on" />
        </Toggle>
        <Toggle label="Off" pressed={false}>
          <Icon name="star" testID="ico-off" />
        </Toggle>
        <Toggle label="Disabled" disabled>
          <Icon name="star" testID="ico-disabled" />
        </Toggle>
      </>,
    );
    expect(new Set(iconStrokes('ico-on'))).toEqual(new Set([lightTheme.colors.toggleTextPressed]));
    expect(new Set(iconStrokes('ico-off'))).toEqual(new Set([lightTheme.colors.toggleText]));
    expect(new Set(iconStrokes('ico-disabled'))).toEqual(new Set([lightTheme.colors.textDisabled]));
  });

  it('keeps an explicit icon colour', () => {
    renderWithTheme(
      <Toggle label="Star" pressed>
        <Icon name="star" color="#123456" testID="ico" />
      </Toggle>,
    );
    expect(new Set(iconStrokes('ico'))).toEqual(new Set(['#123456']));
  });

  it('pads the label with the comp.toggle padding tokens', () => {
    renderWithTheme(<Toggle label="Bold" />);
    // The label sits directly in the padded face, so its parent carries the padding.
    const face = screen.getByText('Bold').parentElement as HTMLElement;
    const { padding } = lightTokens.comp.toggle;
    expect(getComputedStyle(face).paddingLeft).toBe(`${padding.horizontal}px`);
    expect(getComputedStyle(face).paddingTop).toBe(`${padding.vertical}px`);
  });
});
