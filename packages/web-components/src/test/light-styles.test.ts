import { afterEach, describe, expect, it } from 'vitest';
import { addLightStyles } from '../light-styles.js';
import { cleanup } from './fixture.js';

const CSS = 'x-host > a { color: inherit; }';

function styleElements(root: ParentNode): HTMLStyleElement[] {
  return [...root.querySelectorAll<HTMLStyleElement>('style[data-ghds-light-styles="test"]')];
}

describe('addLightStyles', () => {
  afterEach(() => {
    cleanup();
    for (const style of styleElements(document)) style.remove();
  });

  it('adds the styles to the document once, however many hosts ask', () => {
    const one = document.createElement('div');
    const two = document.createElement('div');
    document.body.append(one, two);
    addLightStyles(one, 'test', CSS);
    addLightStyles(two, 'test', CSS);
    const styles = styleElements(document);
    expect(styles).toHaveLength(1);
    expect(styles[0]?.textContent).toBe(CSS);
  });

  it('adds them to the shadow root a host is in, where document styles do not reach', () => {
    const outer = document.createElement('div');
    document.body.append(outer);
    const shadow = outer.attachShadow({ mode: 'open' });
    const host = document.createElement('div');
    shadow.append(host);
    addLightStyles(host, 'test', CSS);
    addLightStyles(host, 'test', CSS);
    expect(styleElements(shadow)).toHaveLength(1);
    expect(styleElements(document)).toHaveLength(0);
  });

  // Lit puts `window.litNonce` on its own fallback styles, for a page whose
  // Content Security Policy allows only inline styles with that nonce.
  it("puts Lit's style nonce on the fallback style element", () => {
    const host = document.createElement('div');
    document.body.append(host);
    const global = globalThis as { litNonce?: string };
    global.litNonce = 'n0nce';
    try {
      addLightStyles(host, 'test', CSS);
      expect(styleElements(document)[0]?.getAttribute('nonce')).toBe('n0nce');
    } finally {
      delete global.litNonce;
    }
  });

  // A same-origin iframe has its own Document and CSSStyleSheet classes.
  it('adds the styles to the document of another window', () => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const inner = frame.contentDocument as Document;
    const host = inner.createElement('div');
    inner.body.append(host);
    addLightStyles(host, 'test', CSS);
    expect(styleElements(inner)).toHaveLength(1);
  });

  it('does nothing for a host that is not in a document', () => {
    const host = document.createElement('div');
    addLightStyles(host, 'test', CSS);
    expect(styleElements(document)).toHaveLength(0);
  });

  // Constructable sheets are not subject to a CSP that blocks inline styles,
  // as Lit's own styles; jsdom has none, so stub the API.
  it('adopts a constructable sheet where the root supports one', () => {
    const outer = document.createElement('div');
    document.body.append(outer);
    const shadow = outer.attachShadow({ mode: 'open' });
    const adopted: CSSStyleSheet[] = [];
    Object.defineProperty(shadow, 'adoptedStyleSheets', {
      get: () => adopted,
      set: (sheets: CSSStyleSheet[]) => adopted.splice(0, adopted.length, ...sheets),
      configurable: true,
    });
    const proto = CSSStyleSheet.prototype as CSSStyleSheet & { replaceSync?: unknown };
    const had = 'replaceSync' in proto;
    const texts = new WeakMap<CSSStyleSheet, string>();
    Object.defineProperty(proto, 'replaceSync', {
      value(this: CSSStyleSheet, text: string) {
        texts.set(this, text);
      },
      configurable: true,
    });
    try {
      const host = document.createElement('div');
      shadow.append(host);
      addLightStyles(host, 'test', CSS);
      addLightStyles(host, 'test', CSS);
      expect(adopted).toHaveLength(1);
      expect(texts.get(adopted[0] as CSSStyleSheet)).toBe(CSS);
      expect(styleElements(shadow)).toHaveLength(0);
    } finally {
      if (!had) delete (proto as { replaceSync?: unknown }).replaceSync;
    }
  });
});
