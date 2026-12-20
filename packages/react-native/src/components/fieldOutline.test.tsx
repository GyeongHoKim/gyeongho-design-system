import { fireEvent, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { fireLayoutAll, lightTheme, outlineStrokes, renderWithTheme } from '../test-utils.js';
import type { Theme } from '../theme/theme.js';
import { DatePicker } from './DatePicker.js';
import { Input } from './Input.js';
import { InputGroup, InputGroupInput } from './InputGroup.js';
import { Textarea } from './Textarea.js';

type ColorKey = keyof Theme['colors'];

interface FieldCase {
  name: string;
  render: (disabled: boolean) => ReactElement;
  /** The element that takes the focus. */
  control: () => HTMLElement;
  outline: { rest: ColorKey; focus: ColorKey; disabledWhileFocused: ColorKey };
}

const textbox = (name: string) => () => screen.getByRole('textbox', { name });

// Select and Combobox test their own outlines next to their other trigger colours.
const FIELDS: FieldCase[] = [
  {
    name: 'Input',
    render: (disabled) => <Input placeholder="Name" disabled={disabled} />,
    control: textbox('Name'),
    outline: { rest: 'borderDefault', focus: 'borderFocus', disabledWhileFocused: 'borderSubtle' },
  },
  {
    name: 'Textarea',
    render: (disabled) => <Textarea label="Bio" disabled={disabled} />,
    control: textbox('Bio'),
    outline: { rest: 'borderDefault', focus: 'borderFocus', disabledWhileFocused: 'borderSubtle' },
  },
  {
    name: 'InputGroup',
    render: (disabled) => (
      <InputGroup disabled={disabled}>
        <InputGroupInput accessibilityLabel="Search" />
      </InputGroup>
    ),
    control: textbox('Search'),
    outline: {
      rest: 'inputGroupStrokeDefault',
      focus: 'inputGroupStrokeFocus',
      disabledWhileFocused: 'inputGroupStrokeDefault',
    },
  },
  {
    name: 'DatePicker',
    render: (disabled) => <DatePicker label="Due" disabled={disabled} />,
    control: () => screen.getByRole('button', { name: 'Due' }),
    outline: {
      rest: 'datePickerFieldStrokeDefault',
      focus: 'datePickerFieldStrokeFocus',
      disabledWhileFocused: 'datePickerFieldStrokeDisabled',
    },
  },
];

describe.each(FIELDS)('$name outline', ({ render, control, outline }) => {
  const { colors } = lightTheme;

  const renderField = () => {
    const result = renderWithTheme(render(false));
    // The outline is drawn only once its view has a size.
    fireLayoutAll(result.container, { width: 240, height: 48 });
    return result;
  };

  const outlineOf = (container: HTMLElement) => [...new Set(outlineStrokes(container))];

  it('uses the focus colour while focused and the rest colour after blur', () => {
    const { container } = renderField();
    expect(outlineOf(container)).toEqual([colors[outline.rest]]);
    fireEvent.focus(control());
    expect(outlineOf(container)).toEqual([colors[outline.focus]]);
    fireEvent.blur(control());
    expect(outlineOf(container)).toEqual([colors[outline.rest]]);
  });

  it('drops the focus colour when disabled while focused', () => {
    const { container, rerender } = renderField();
    fireEvent.focus(control());
    rerender(render(true));
    expect(outlineOf(container)).toEqual([colors[outline.disabledWhileFocused]]);
  });
});

describe('InputGroup outline when invalid', () => {
  it('keeps the danger colour while focused', () => {
    const { container } = renderWithTheme(
      <InputGroup invalid>
        <InputGroupInput accessibilityLabel="Search" />
      </InputGroup>,
    );
    fireLayoutAll(container, { width: 240, height: 48 });
    fireEvent.focus(screen.getByRole('textbox', { name: 'Search' }));
    expect([...new Set(outlineStrokes(container))]).toEqual([
      lightTheme.colors.inputGroupStrokeDanger,
    ]);
  });
});
