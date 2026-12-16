/**
 * GHD-139: the sketch fill of `<gh-date-picker>` is opaque, so the value and the
 * calendar icon must be painted above it. Paint order needs Chromium, not jsdom.
 */
import '@ghds/tokens/css';
import '@ghds/web-components/date-picker';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('gh-date-picker in Chromium (GHD-139)', () => {
  afterEach(() => document.body.replaceChildren());

  it.each([
    ['the value', 'value="2026-12-16"', 'input'],
    ['the placeholder', '', 'input'],
    ['the calendar icon', '', '.trigger'],
    ['the value of a disabled field', 'value="2026-12-16" disabled', 'input'],
  ])('paints %s above the sketch fill', async (_name, attributes, selector) => {
    document.body.innerHTML = `<gh-date-picker label="Due date" ${attributes}></gh-date-picker>`;
    const root = document.querySelector('gh-date-picker')?.shadowRoot as ShadowRoot;
    const fill = await vi.waitFor(() => {
      const path = root.querySelector<SVGPathElement>('.sketch-fill');
      expect(path).not.toBeNull();
      return path as SVGPathElement;
    });
    // The sketch lets the pointer through; make it hittable to read the paint order.
    fill.style.pointerEvents = 'auto';

    const content = root.querySelector(selector) as HTMLElement;
    const box = content.getBoundingClientRect();
    const stack = root.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    const layer = stack.findIndex((element) => content.contains(element));
    expect(stack).toContain(fill);
    expect(layer).toBeGreaterThanOrEqual(0);
    expect(layer).toBeLessThan(stack.indexOf(fill));
  });

  // The outline colour is too faint for an icon; React uses the text colour too.
  it.each(['light', 'dark'])('draws the calendar icon in the text colour (%s)', async (theme) => {
    document.body.innerHTML = `<div data-theme="${theme}"><gh-date-picker label="Due date" value="2026-12-16"></gh-date-picker></div>`;
    const root = document.querySelector('gh-date-picker')?.shadowRoot as ShadowRoot;
    const input = await vi.waitFor(() => {
      expect(root.querySelector('gh-icon')).not.toBeNull();
      return root.querySelector('input') as HTMLInputElement;
    });
    const color = () => getComputedStyle(root.querySelector('gh-icon') as Element).color;
    expect(color()).toBe(getComputedStyle(input).color);
    input.focus();
    expect(color()).toBe(getComputedStyle(input).color);
  });
});
