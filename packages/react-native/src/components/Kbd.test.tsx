import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  cssColor,
  darkTheme,
  fireLayout,
  lightTheme,
  outlineStrokes,
  renderWithTheme,
  textColorOf,
} from '../test-utils.js';
import { Kbd } from './Kbd.js';

describe('Kbd', () => {
  it('renders the key label', () => {
    renderWithTheme(<Kbd>Ctrl</Kbd>);
    expect(screen.getByText('Ctrl')).toBeInTheDocument();
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('draws the key in the kbd tokens', () => {
      renderWithTheme(<Kbd testID="kbd">Enter</Kbd>, theme);
      fireLayout('kbd', { width: 48, height: 24 });
      expect(textColorOf('Enter')).toBe(cssColor(theme.colors.kbdText));
      expect(new Set(outlineStrokes('kbd'))).toEqual(new Set([theme.colors.kbdStroke]));
    });
  });
});
