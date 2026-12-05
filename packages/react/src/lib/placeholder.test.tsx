import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  createPlaceholderRuleRef,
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

  it('installs the rule into a shadow root once', () => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    installPlaceholderRule(shadow);
    installPlaceholderRule(shadow);
    expect(shadow.querySelectorAll('style')).toHaveLength(1);
    expect(shadow.querySelector('style')?.textContent).toContain(RULE_SELECTOR);
  });

  it('on React 18, installs the rule where the field is rendered', () => {
    const install = createPlaceholderRuleRef('18.3.1');
    // A field in a shadow root: the parent document's <head> would not reach it.
    const shadow = document.createElement('div').attachShadow({ mode: 'open' });
    const shadowField = document.createElement('input');
    shadow.appendChild(shadowField);
    install(shadowField);
    expect(shadow.querySelectorAll('style')).toHaveLength(1);
    // A field in another document, such as an iframe or a popup window.
    const frameDoc = document.implementation.createHTMLDocument('');
    const frameField = frameDoc.createElement('input');
    frameDoc.body.appendChild(frameField);
    install(frameField);
    expect(frameDoc.head.querySelectorAll('style')).toHaveLength(1);
    // Detached, and unmounting: nothing to install into.
    expect(() => install(document.createElement('input'))).not.toThrow();
    expect(() => install(null)).not.toThrow();
  });

  it('on React 19, leaves the rule to the hoisted <style>', () => {
    const shadow = document.createElement('div').attachShadow({ mode: 'open' });
    const field = document.createElement('input');
    shadow.appendChild(field);
    createPlaceholderRuleRef('19.0.0')(field);
    expect(shadow.querySelector('style')).toBeNull();
  });

  it('includes the rule in server-rendered HTML', () => {
    expect(renderToString(<PlaceholderStyle />)).toContain(RULE_SELECTOR);
  });
});
