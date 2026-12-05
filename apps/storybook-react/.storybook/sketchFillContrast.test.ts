import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contrastOnSketchFill } from './sketchFillContrast';

// These tests run in node, so elements are stand-ins holding computed styles.
interface FakeElement {
  localName: string;
  style: Record<string, string>;
  /** Computed `::placeholder` style; set only on a field whose placeholder is shown. */
  placeholderStyle?: Record<string, string>;
  parentElement: FakeElement | null;
  fillPath: FakeElement | null;
  hasAttribute: (name: string) => boolean;
  getAttribute: (name: string) => string | null;
  querySelector: () => FakeElement | null;
  matches: (selector: string) => boolean;
}

function fake(
  parent: FakeElement | null,
  style: Record<string, string> = {},
  fill?: string,
): FakeElement {
  const fillPath = fill === undefined ? null : fake(null, { fill });
  return {
    localName: 'span',
    style: {
      backgroundImage: 'none',
      backgroundColor: 'rgba(0, 0, 0, 0)',
      color: 'rgb(255, 255, 255)',
      fontSize: '16px',
      fontWeight: '400',
      opacity: '1',
      ...style,
    },
    parentElement: parent,
    fillPath,
    hasAttribute: (name) => name === 'data-ghds-sketch-fill' && fillPath !== null,
    getAttribute: () => null,
    querySelector: () => fillPath,
    matches: () => false,
  };
}

/** An empty `<input>` showing its placeholder. */
function fakeInput(
  parent: FakeElement,
  style: Record<string, string>,
  placeholderStyle: Record<string, string>,
  placeholder = 'Search',
): FakeElement {
  const input = fake(parent, style);
  return {
    ...input,
    localName: 'input',
    placeholderStyle,
    getAttribute: (name) => (name === 'placeholder' ? placeholder : null),
    matches: (selector) => selector === ':placeholder-shown',
  };
}

const page = fake(null, { backgroundColor: 'rgb(250, 249, 247)' });
const BLACK = 'rgb(0, 0, 0)';

function measure(element: FakeElement): boolean | null {
  return contrastOnSketchFill(element as unknown as Element);
}

describe('contrastOnSketchFill', () => {
  beforeEach(() => {
    vi.stubGlobal('getComputedStyle', (element: FakeElement, pseudo?: string) =>
      pseudo === '::placeholder' ? element.placeholderStyle : element.style,
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('accepts text that contrasts with its fill', () => {
    expect(measure(fake(fake(page, {}, BLACK)))).toBe(true);
  });

  it('rejects text close to its fill, even if it contrasts with the page', () => {
    expect(measure(fake(fake(page, {}, BLACK), { color: 'rgb(20, 20, 20)' }))).toBe(false);
  });

  it('applies the 3:1 threshold to large text', () => {
    const host = fake(page, {}, 'rgb(255, 255, 255)');
    const color = 'rgb(140, 140, 140)'; // about 3.4:1 on white
    expect(measure(fake(host, { color }))).toBe(false);
    expect(measure(fake(host, { color, fontSize: '24px' }))).toBe(true);
  });

  it('counts opacity on the text and between it and the fill', () => {
    const host = fake(page, {}, BLACK);
    expect(measure(fake(host, { opacity: '0.1' }))).toBe(false);
    expect(measure(fake(fake(host, { opacity: '0.1' })))).toBe(false);
  });

  it('leaves text to axe when the host or an ancestor of it is translucent', () => {
    expect(measure(fake(fake(page, { opacity: '0.5' }, BLACK)))).toBeNull();
    expect(measure(fake(fake(fake(page, { opacity: '0.5' }), {}, BLACK)))).toBeNull();
  });

  it('leaves text off a fill, or on its own background, to axe', () => {
    expect(measure(fake(page))).toBeNull();
    const box = fake(fake(page, {}, BLACK), { backgroundColor: 'rgb(255, 255, 255)' });
    expect(measure(fake(box))).toBeNull();
  });

  describe('placeholder (GHD-108)', () => {
    const white = () => fake(page, {}, 'rgb(255, 255, 255)');

    it('measures the visible placeholder, not the value colour', () => {
      // The value colour would pass; the placeholder (about 1.7:1) fails.
      const light = { color: 'rgb(200, 200, 200)', opacity: '1' };
      expect(measure(fakeInput(white(), { color: BLACK }, light))).toBe(false);
      // The value colour would fail; the placeholder (about 7.6:1) passes.
      const dark = { color: 'rgb(84, 84, 84)', opacity: '1' };
      expect(measure(fakeInput(white(), { color: 'rgb(200, 200, 200)' }, dark))).toBe(true);
    });

    it('multiplies the placeholder opacity in', () => {
      // Black at 0.2 on white is about 1.6:1; the value colour alone would pass.
      const faint = { color: BLACK, opacity: '0.2' };
      expect(measure(fakeInput(white(), { color: BLACK }, faint))).toBe(false);
    });

    it('measures the value colour once the field has a value', () => {
      const field = { ...fake(white(), { color: BLACK }), localName: 'input' };
      expect(measure(field)).toBe(true);
    });

    it('measures a placeholder computed as color(srgb …)', () => {
      // Firefox's default placeholder, and Chromium's color-mix() results, compute to this form.
      // axe never reads ::placeholder, so leaving it to axe would pass it unmeasured.
      const black = fake(page, {}, BLACK);
      const firefoxDefault = { color: 'color(srgb 0 0 0 / 0.54)', opacity: '1' };
      expect(measure(fakeInput(black, { color: 'rgb(255, 255, 255)' }, firefoxDefault))).toBe(
        false,
      );
      // 0.33 of 255 is about rgb(84, 84, 84): about 7.6:1 on white.
      const dark = { color: 'color(srgb 0.33 0.33 0.33)', opacity: '1' };
      expect(measure(fakeInput(white(), { color: 'rgb(200, 200, 200)' }, dark))).toBe(true);
    });

    it('clips out-of-range color(srgb …) channels to what the screen paints', () => {
      // Computed color() keeps out-of-range components; the display clips them.
      // color(srgb 2 2 2) paints white, so it fails on a white fill.
      const overWhite = { color: 'color(srgb 2 2 2)', opacity: '1' };
      expect(measure(fakeInput(white(), { color: BLACK }, overWhite))).toBe(false);
      // Negative components paint black, so they fail on a black fill.
      const black = fake(page, {}, BLACK);
      const underBlack = { color: 'color(srgb -0.5 -0.5 -0.5)', opacity: '1' };
      expect(measure(fakeInput(black, { color: 'rgb(255, 255, 255)' }, underBlack))).toBe(false);
    });

    it('fails a placeholder colour it cannot convert, since axe never measures it', () => {
      // Firefox computes oklch() as is; a nearly white one on white would otherwise pass.
      const wide = { color: 'oklch(0.95 0 0)', opacity: '1' };
      expect(measure(fakeInput(white(), { color: BLACK }, wide))).toBe(false);
    });

    it('reads color(srgb …) channels serialized with an exponent', () => {
      const black = fake(page, {}, BLACK);
      const nearBlack = { color: 'color(srgb 1e-05 1e-05 1e-05)', opacity: '1' };
      expect(measure(fakeInput(black, { color: 'rgb(255, 255, 255)' }, nearBlack))).toBe(false);
      expect(measure(fakeInput(white(), { color: 'rgb(255, 255, 255)' }, nearBlack))).toBe(true);
    });

    it('measures the value colour when the placeholder is empty', () => {
      // Firefox matches :placeholder-shown for placeholder="", which paints no text.
      const faint = { color: 'rgb(250, 250, 250)', opacity: '1' };
      expect(measure(fakeInput(white(), { color: BLACK }, faint, ''))).toBe(true);
    });

    it('applies the threshold for the placeholder typography, not the field', () => {
      // About 3.4:1 on white: enough for 24px text, not for a 16px placeholder.
      const small = {
        color: 'rgb(140, 140, 140)',
        opacity: '1',
        fontSize: '16px',
        fontWeight: '400',
      };
      expect(measure(fakeInput(white(), { color: BLACK, fontSize: '24px' }, small))).toBe(false);
      const large = { ...small, fontSize: '24px' };
      expect(measure(fakeInput(white(), { color: BLACK, fontSize: '16px' }, large))).toBe(true);
    });
  });
});
