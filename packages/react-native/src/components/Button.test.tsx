import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { darkTheme, lightTheme, renderWithTheme } from '../test-utils.js';
import type { Theme } from '../theme/theme.js';
import { Button } from './Button.js';

describe('Button', () => {
  it('renders its label with the button role', () => {
    renderWithTheme(<Button label="Save" />);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeInTheDocument();
  });

  it('calls onPress when pressed', () => {
    const onPress = vi.fn();
    renderWithTheme(<Button label="Save" onPress={onPress} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = vi.fn();
    renderWithTheme(<Button label="Save" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('exposes the disabled accessibility state', () => {
    renderWithTheme(<Button label="Save" disabled />);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('renders the danger variant', () => {
    renderWithTheme(<Button label="Delete" variant="danger" testID="danger-btn" />);
    expect(screen.getByTestId('danger-btn')).toBeInTheDocument();
  });

  /** Lay out the button (react-native-web never fires onLayout under jsdom). */
  function layout(testID: string) {
    act(() => {
      const node = screen.getByTestId(testID) as HTMLElement & {
        __reactLayoutHandler?: (e: unknown) => void;
      };
      node.__reactLayoutHandler?.({
        nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 40 } },
      });
    });
  }

  /** Paths painted as filled regions (the background), and their colours. */
  function filledRegions(container: HTMLElement): (string | null)[] {
    return Array.from(container.querySelectorAll('svg path'))
      .map((p) => p.getAttribute('fill'))
      .filter((fill) => fill !== 'none');
  }

  // GHD-99: the RN Button drew a sparse hachure fill, so its white label sat
  // mostly on the page background. It now paints a solid fill region like the
  // React Button and the primary gh-button, so the label keeps 4.5:1.
  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)('paints a solid primary background behind the label (%s)', (_name, theme: Theme) => {
    const { container } = renderWithTheme(<Button label="Save" testID="btn" />, theme);
    layout('btn');
    const fills = filledRegions(container);
    expect(fills.length).toBeGreaterThan(0);
    expect(new Set(fills)).toEqual(new Set([theme.colors.buttonBgPrimary]));
  });

  it('paints a solid danger background behind the label', () => {
    const { container } = renderWithTheme(<Button label="Delete" variant="danger" testID="btn" />);
    layout('btn');
    expect(new Set(filledRegions(container))).toEqual(new Set([lightTheme.colors.buttonBgDanger]));
  });

  /** Colours of the stroked outline paths (unfilled). */
  function outlineStrokes(container: HTMLElement): (string | null)[] {
    return Array.from(container.querySelectorAll('svg path'))
      .filter((p) => p.getAttribute('fill') === 'none')
      .map((p) => p.getAttribute('stroke'));
  }

  // GHD-104: the outline was drawn in the fill colour, and a pressed danger
  // button used the hover fill. Both now use the tokens the React Button uses.
  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)('tokens shared with the React Button (%s)', (_name, theme: Theme) => {
    it.each([
      ['primary', 'buttonStrokePrimary'],
      ['danger', 'buttonStrokeDanger'],
    ] as const)('draws the %s outline with comp.button.stroke', (variant, strokeKey) => {
      const { container } = renderWithTheme(
        <Button label="Go" variant={variant} testID="btn" />,
        theme,
      );
      layout('btn');
      const strokes = outlineStrokes(container);
      expect(strokes.length).toBeGreaterThan(0);
      expect(new Set(strokes)).toEqual(new Set([theme.colors[strokeKey]]));
    });

    it('draws the disabled outline with comp.button.stroke.neutral', () => {
      const { container } = renderWithTheme(<Button label="Go" disabled testID="btn" />, theme);
      layout('btn');
      expect(new Set(outlineStrokes(container))).toEqual(
        new Set([theme.colors.buttonStrokeNeutral]),
      );
    });

    it.each([
      ['primary', 'buttonBgPrimaryActive', 'buttonBgPrimary'],
      ['danger', 'buttonBgDangerActive', 'buttonBgDanger'],
    ] as const)(
      'fills a pressed %s button with comp.button.bg active',
      (variant, fillKey, restKey) => {
        const { container } = renderWithTheme(
          <Button label="Go" variant={variant} testID="btn" />,
          theme,
        );
        layout('btn');
        const button = screen.getByTestId('btn');
        // react-native-web starts a press from Space on a focused button, and
        // ends it on the matching keyup, which it listens for on the document.
        fireEvent.keyDown(button, { key: ' ' });
        try {
          expect(new Set(filledRegions(container))).toEqual(new Set([theme.colors[fillKey]]));
        } finally {
          fireEvent.keyUp(button, { key: ' ' });
        }
        expect(new Set(filledRegions(container))).toEqual(new Set([theme.colors[restKey]]));
      },
    );
  });

  it('paints the disabled background solid as well', () => {
    const { container } = renderWithTheme(<Button label="Save" disabled testID="btn" />);
    layout('btn');
    expect(new Set(filledRegions(container))).toEqual(
      new Set([lightTheme.colors.buttonBgPrimaryDisabled]),
    );
  });
});
