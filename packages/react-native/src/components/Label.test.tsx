import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { cssColor, darkTheme, lightTheme, renderWithTheme, textColorOf } from '../test-utils.js';
import { Label } from './Label.js';

describe('Label', () => {
  it('renders its text', () => {
    renderWithTheme(<Label>Email</Label>);
    expect(screen.getByText('Email')).toBeInTheDocument();
  });

  it('associates with a field via nativeID', () => {
    renderWithTheme(<Label nativeID="email-label">Email</Label>);
    expect(screen.getByText('Email')).toHaveAttribute('id', 'email-label');
  });

  describe.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('in the %s theme', (_name, theme) => {
    it('paints its text in the label colour', () => {
      renderWithTheme(<Label>Email</Label>, theme);
      expect(textColorOf('Email')).toBe(cssColor(theme.colors.labelText));
    });

    it('paints its text in the disabled label colour when disabled', () => {
      renderWithTheme(<Label disabled>Email</Label>, theme);
      expect(textColorOf('Email')).toBe(cssColor(theme.colors.labelTextDisabled));
    });
  });
});
