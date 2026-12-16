/**
 * GHD-140: the ring of `<gh-spinner>` fills the box its size gives it. Layout
 * needs Chromium, not jsdom.
 */
import '@ghds/tokens/css';
import '@ghds/web-components/spinner';
import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('gh-spinner in Chromium (GHD-140)', () => {
  afterEach(() => document.body.replaceChildren());

  it.each(['sm', 'md', 'lg'] as const)('draws its ring at the %s size', async (size) => {
    document.body.innerHTML = `<gh-spinner size="${size}"></gh-spinner>`;
    const root = document.querySelector('gh-spinner')?.shadowRoot as ShadowRoot;
    await vi.waitFor(() => expect(root.querySelector('.sketch-stroke')).not.toBeNull());

    // The computed size, because the bounding box grows and shrinks as the ring turns.
    const { width, height } = getComputedStyle(root.querySelector('.sketch') as SVGSVGElement);
    const diameter = tokens.comp.spinner.size[size];
    expect({ width, height }).toEqual({ width: diameter, height: diameter });
  });
});
