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

  // The host used to fade instead, unlike the other fields (GHD-144).
  it.each(['light', 'dark'])(
    'shows a disabled field in the disabled colours (%s)',
    async (theme) => {
      document.body.innerHTML = `<div data-theme="${theme}"><gh-date-picker label="Due date" disabled></gh-date-picker></div>`;
      const host = document.querySelector('gh-date-picker') as HTMLElement;
      const root = host.shadowRoot as ShadowRoot;
      const fill = await vi.waitFor(() => {
        expect(root.querySelector('.sketch-fill')).not.toBeNull();
        expect(root.querySelector('gh-icon')).not.toBeNull();
        return root.querySelector('.sketch-fill') as SVGPathElement;
      });
      /** What a token resolves to in this theme, in the format of a computed colour. */
      const token = (name: string) => {
        const probe = document.createElement('span');
        probe.style.color = `var(${name})`;
        host.parentElement?.append(probe);
        const { color } = getComputedStyle(probe);
        probe.remove();
        return color;
      };
      const input = root.querySelector('input') as HTMLInputElement;
      const textColor = token('--comp-datePicker-text-disabled');
      expect(getComputedStyle(input).color).toBe(textColor);
      expect(getComputedStyle(input, '::placeholder').color).toBe(textColor);
      expect(getComputedStyle(root.querySelector('gh-icon') as Element).color).toBe(textColor);
      expect(getComputedStyle(fill).fill).toBe(token('--comp-datePicker-field-bg-disabled'));
      expect(getComputedStyle(host).color).toBe(token('--comp-datePicker-field-stroke-disabled'));
      expect(getComputedStyle(host).opacity).toBe('1');
    },
  );
});
