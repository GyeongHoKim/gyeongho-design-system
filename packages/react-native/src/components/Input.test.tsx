import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { lightTheme } from '../theme/theme.js';
import { Input } from './Input.js';

describe('Input', () => {
  it('renders an accessible field from its placeholder', () => {
    renderWithTheme(<Input placeholder="Email" testID="email" />);
    expect(screen.getByTestId('email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
  });

  it('calls onChangeText as the user types', () => {
    const onChangeText = vi.fn();
    renderWithTheme(<Input placeholder="Email" testID="email" onChangeText={onChangeText} />);
    fireEvent.change(screen.getByTestId('email'), { target: { value: 'hi@ghds.dev' } });
    expect(onChangeText).toHaveBeenCalledWith('hi@ghds.dev');
  });

  it('prefers an explicit accessibility label over the placeholder', () => {
    renderWithTheme(
      <Input placeholder="you@example.com" accessibilityLabel="Email address" testID="email" />,
    );
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
  });

  it('is read-only when disabled', () => {
    renderWithTheme(<Input placeholder="Email" testID="email" disabled />);
    const field = screen.getByTestId('email');
    expect(field).toHaveAttribute('readonly');
    expect(field).not.toHaveAttribute('readonly', 'false');
  });

  it('announces the disabled state, which readonly alone does not (GHD-106)', () => {
    renderWithTheme(<Input placeholder="Email" testID="email" disabled />);
    expect(screen.getByTestId('email')).toHaveAttribute('aria-disabled', 'true');
  });

  describe('placeholder colour (GHD-108)', () => {
    const placeholderColor = (el: HTMLElement) =>
      el.style.getPropertyValue('--placeholderTextColor');

    it('paints the placeholder with the placeholder token', () => {
      renderWithTheme(<Input placeholder="Email" testID="email" />);
      expect(placeholderColor(screen.getByTestId('email'))).toBe(
        lightTheme.colors.inputTextPlaceholder,
      );
    });

    it('uses the disabled text token for the placeholder when disabled', () => {
      const { rerender } = renderWithTheme(<Input placeholder="Email" testID="email" />);
      rerender(<Input placeholder="Email" testID="email" disabled />);
      expect(placeholderColor(screen.getByTestId('email'))).toBe(
        lightTheme.colors.inputTextDisabled,
      );
    });
  });
});
