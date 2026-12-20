import { describe, expect, it } from 'vitest';
import {
  cssBody,
  cssValue,
  nearestWeight,
  rnFontFamily,
  rnNumber,
  rnShadow,
} from '../scripts/sd-transforms.mjs';

describe('rnNumber', () => {
  it('turns px lengths into numbers', () => {
    expect(rnNumber('16px')).toBe(16);
    expect(rnNumber('-0.5px')).toBe(-0.5);
  });

  it('turns ms durations into numbers', () => {
    expect(rnNumber('200ms')).toBe(200);
  });

  it('leaves other values alone', () => {
    expect(rnNumber('#ffffff')).toBe('#ffffff');
    expect(rnNumber('1.5rem')).toBe('1.5rem');
  });
});

describe('rnShadow', () => {
  it('converts a CSS box-shadow into RN shadow props', () => {
    expect(rnShadow('0px 2px 6px 0px rgba(28, 25, 22, 0.12)')).toEqual({
      shadowColor: '#1c1916',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 6,
      elevation: 6,
    });
  });

  it('treats an rgb() colour as fully opaque', () => {
    expect(rnShadow('1px 1px 0px 0px rgb(0, 0, 0)')).toMatchObject({
      shadowColor: '#000000',
      shadowOpacity: 1,
    });
  });
});

describe('cssValue', () => {
  it('keeps an alias as a var() reference', () => {
    expect(cssValue({ $value: '#ffffff', original: { $value: '{sys.a.b}' } })).toBe(
      'var(--sys-a-b)',
    );
  });

  it('swaps each alias inside a composite value', () => {
    const token = {
      $value: '0px 2px 6px 0px #000000',
      original: { $value: '0px 2px {sys.blur.md} 0px {sys.color.shadow}' },
    };
    expect(cssValue(token)).toBe('0px 2px var(--sys-blur-md) 0px var(--sys-color-shadow)');
  });

  it('passes a literal through', () => {
    expect(cssValue({ $value: '16px', original: { $value: '16px' } })).toBe('16px');
  });
});

describe('cssBody', () => {
  it('returns the declarations inside a single block', () => {
    expect(cssBody('/* header */\n:root {\n  --a: 1;\n  --b: 2;\n}\n')).toBe(
      '  --a: 1;\n  --b: 2;',
    );
  });
});

describe('nearestWeight', () => {
  it('follows the CSS font-matching rule for a missing weight', () => {
    expect(nearestWeight(500, [400, 700])).toBe(400);
    expect(nearestWeight(400, [500, 700])).toBe(500);
    expect(nearestWeight(600, [400, 700])).toBe(700);
    expect(nearestWeight(300, [400, 700])).toBe(400);
  });
});

describe('rnFontFamily', () => {
  it('uses the first family name of an unmapped stack for every weight', () => {
    expect(rnFontFamily("'Inter', system-ui, sans-serif")).toEqual({
      ios: { 400: 'Inter', 500: 'Inter', 700: 'Inter' },
      android: { 400: 'Inter', 500: 'Inter', 700: 'Inter' },
    });
  });
});
