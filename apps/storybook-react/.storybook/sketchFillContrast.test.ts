import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contrastOnSketchFill } from './sketchFillContrast';

// These tests run in node, so elements are stand-ins holding computed styles.
interface FakeElement {
  style: Record<string, string>;
  parentElement: FakeElement | null;
  fillPath: FakeElement | null;
  hasAttribute: (name: string) => boolean;
  querySelector: () => FakeElement | null;
}

function fake(
  parent: FakeElement | null,
  style: Record<string, string> = {},
  fill?: string,
): FakeElement {
  const fillPath = fill === undefined ? null : fake(null, { fill });
  return {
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
    querySelector: () => fillPath,
  };
}

const page = fake(null, { backgroundColor: 'rgb(250, 249, 247)' });
const BLACK = 'rgb(0, 0, 0)';

function measure(element: FakeElement): boolean | null {
  return contrastOnSketchFill(element as unknown as Element);
}

describe('contrastOnSketchFill', () => {
  beforeEach(() => {
    vi.stubGlobal('getComputedStyle', (element: FakeElement) => element.style);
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
});
