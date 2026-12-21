import { describe, expect, it } from 'vitest';
import { highlightedRowStyle, onFillStyle, optionRowStateStyle } from './forcedColors.js';

describe('optionRowStateStyle', () => {
  const state = { selected: false, highlighted: false, disabled: false, forcedColors: true };

  it('leaves a plain row alone', () => {
    expect(optionRowStateStyle(state)).toEqual({});
  });

  it('keeps the colours of a selected row', () => {
    expect(optionRowStateStyle({ ...state, selected: true })).toEqual(onFillStyle);
  });

  it('rings a highlighted row with the transparent ring the browser paints', () => {
    expect(optionRowStateStyle({ ...state, highlighted: true })).toEqual(highlightedRowStyle);
  });

  it('rings the highlighted selected row in its label colour in forced colors mode', () => {
    const style = optionRowStateStyle({ ...state, selected: true, highlighted: true });
    expect(style.forcedColorAdjust).toBe('none');
    expect(style.outline).toContain('currentColor');
  });

  it('keeps that ring transparent in normal mode, where currentColor would show', () => {
    const style = optionRowStateStyle({
      ...state,
      selected: true,
      highlighted: true,
      forcedColors: false,
    });
    expect(style).toEqual({ ...onFillStyle, ...highlightedRowStyle });
  });

  it.each([[{ selected: true }], [{ highlighted: true }], [{ selected: true, highlighted: true }]])(
    'gives a disabled row nothing (%o)',
    (flags) => {
      expect(optionRowStateStyle({ ...state, ...flags, disabled: true })).toEqual({});
    },
  );
});
