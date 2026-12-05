import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PLACEHOLDER_ATTRIBUTES, PlaceholderStyle, placeholderColor } from './placeholder.js';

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

  it('includes the rule in server-rendered HTML', () => {
    expect(renderToString(<PlaceholderStyle />)).toContain(RULE_SELECTOR);
  });
});
