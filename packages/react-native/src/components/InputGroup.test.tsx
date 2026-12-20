import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fireLayout, outlineStrokes, renderWithTheme } from '../test-utils.js';
import { lightTheme } from '../theme/theme.js';
import { InputGroup, InputGroupAddon, InputGroupInput } from './InputGroup.js';

describe('InputGroup', () => {
  it('renders an input with leading and trailing addons', () => {
    renderWithTheme(
      <InputGroup testID="group">
        <InputGroupAddon>@</InputGroupAddon>
        <InputGroupInput placeholder="username" testID="field" />
        <InputGroupAddon>.dev</InputGroupAddon>
      </InputGroup>,
    );
    expect(screen.getByTestId('group')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('username')).toBeInTheDocument();
    expect(screen.getByText('@')).toBeInTheDocument();
    expect(screen.getByText('.dev')).toBeInTheDocument();
  });

  it('calls onChangeText as the user types', () => {
    const onChangeText = vi.fn();
    renderWithTheme(
      <InputGroup>
        <InputGroupInput placeholder="name" testID="field" onChangeText={onChangeText} />
      </InputGroup>,
    );
    fireEvent.change(screen.getByTestId('field'), { target: { value: 'ada' } });
    expect(onChangeText).toHaveBeenCalledWith('ada');
  });

  it('disables the inner input when the group is disabled', () => {
    renderWithTheme(
      <InputGroup disabled>
        <InputGroupInput placeholder="name" testID="field" />
      </InputGroup>,
    );
    expect(screen.getByTestId('field')).toHaveAttribute('readonly');
    // readonly alone does not announce "disabled" (GHD-106).
    expect(screen.getByTestId('field')).toHaveAttribute('aria-disabled', 'true');
  });

  it('outlines an invalid group in the danger stroke, even while focused', () => {
    renderWithTheme(
      <InputGroup invalid testID="group">
        <InputGroupInput placeholder="name" testID="field" />
      </InputGroup>,
    );
    fireLayout('group', { width: 240, height: 40 });
    expect(new Set(outlineStrokes('group'))).toEqual(
      new Set([lightTheme.colors.inputGroupStrokeDanger]),
    );
    fireEvent.focus(screen.getByTestId('field'));
    expect(new Set(outlineStrokes('group'))).toEqual(
      new Set([lightTheme.colors.inputGroupStrokeDanger]),
    );
  });

  // react-native-web gives React Native's `position: relative` default to View
  // and Text only. An unpositioned control is painted *under* the absolutely
  // positioned SketchBackground, so the solid fill hid its text (GHD-96).
  it('positions its input so the solid sketch fill cannot cover it on web', () => {
    renderWithTheme(
      <InputGroup>
        <InputGroupInput placeholder="username" />
      </InputGroup>,
    );
    expect(getComputedStyle(screen.getByPlaceholderText('username')).position).toBe('relative');
  });

  describe('placeholder colour (GHD-108)', () => {
    const placeholderColor = (el: HTMLElement) =>
      el.style.getPropertyValue('--placeholderTextColor');

    it('paints the placeholder with the placeholder token', () => {
      renderWithTheme(
        <InputGroup>
          <InputGroupInput placeholder="name" testID="field" />
        </InputGroup>,
      );
      expect(placeholderColor(screen.getByTestId('field'))).toBe(
        lightTheme.colors.inputGroupTextPlaceholder,
      );
    });

    it('uses the disabled text token when only the group is disabled', () => {
      renderWithTheme(
        <InputGroup disabled>
          <InputGroupInput placeholder="name" testID="field" />
        </InputGroup>,
      );
      expect(placeholderColor(screen.getByTestId('field'))).toBe(
        lightTheme.colors.inputGroupTextDisabled,
      );
    });
  });
});
