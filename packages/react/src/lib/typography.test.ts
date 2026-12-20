import { tokens } from '@ghds/tokens';
import { describe, expect, it } from 'vitest';
import { type TextRole, textStyle } from './typography.js';

const ROLES = Object.keys(tokens.sys.typography).filter(
  (key): key is TextRole =>
    'fontFamily' in tokens.sys.typography[key as keyof typeof tokens.sys.typography],
);

describe('textStyle', () => {
  it('accepts every role the components use', () => {
    expect(ROLES).toEqual(expect.arrayContaining(['title', 'body', 'label', 'caption']));
  });

  it.each(ROLES)('gives the %s family, size and line height', (role) => {
    const t = tokens.sys.typography[role];
    expect(textStyle(role)).toEqual({
      fontFamily: t.fontFamily,
      fontSize: t.fontSize,
      lineHeight: String(t.lineHeight),
    });
  });

  it.each(ROLES)('adds the %s weight only when asked', (role) => {
    expect(textStyle(role)).not.toHaveProperty('fontWeight');
    expect(textStyle(role, { weight: true })).toEqual({
      ...textStyle(role),
      fontWeight: tokens.sys.typography[role].fontWeight,
    });
  });
});
