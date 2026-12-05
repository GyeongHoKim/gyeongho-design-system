import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  installPlaceholderRule,
  PLACEHOLDER_ATTRIBUTES,
  PlaceholderStyle,
  placeholderColor,
  rendersHoistedStyles,
} from './placeholder.js';

const RULE_SELECTOR = '[data-ghds-placeholder]::placeholder';

function placeholderRules(): HTMLStyleElement[] {
  return [...document.querySelectorAll('style')].filter((style) =>
    style.textContent?.includes(RULE_SELECTOR),
  );
}

describe('placeholder helper', () => {
  it('sets the placeholder colour variable', () => {
    expect(placeholderColor('var(--x, #000)')).toEqual({
      '--ghds-placeholder-color': 'var(--x, #000)',
    });
  });

  it('marks the element for the shared rule', () => {
    expect(PLACEHOLDER_ATTRIBUTES).toEqual({ 'data-ghds-placeholder': '' });
  });

  it('renders one shared rule however many fields mount', () => {
    render(
      <>
        <PlaceholderStyle />
        <PlaceholderStyle />
      </>,
    );
    const rules = placeholderRules();
    expect(rules).toHaveLength(1);
    expect(rules[0]?.textContent).toContain('color:var(--ghds-placeholder-color)');
    expect(rules[0]?.textContent).toContain('opacity:1');
  });

  it('hoists the rule only on React 19 and later', () => {
    // React 18 renders <style> in place, between the field's own elements (an
    // InputGroup addon and its input), so it must not render one there.
    expect(rendersHoistedStyles('18.3.1')).toBe(false);
    expect(rendersHoistedStyles('19.0.0')).toBe(true);
    expect(rendersHoistedStyles('20.1.0')).toBe(true);
  });

  it('installs the rule into <head> once for React 18', () => {
    const doc = document.implementation.createHTMLDocument('');
    installPlaceholderRule(doc);
    installPlaceholderRule(doc);
    const rules = [...doc.head.querySelectorAll('style')].filter((style) =>
      style.textContent?.includes(RULE_SELECTOR),
    );
    expect(rules).toHaveLength(1);
    expect(doc.body.querySelector('style')).toBeNull();
  });

  it('includes the rule in server-rendered HTML', () => {
    expect(renderToString(<PlaceholderStyle />)).toContain(RULE_SELECTOR);
  });
});
