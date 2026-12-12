/**
 * GHD-108: the placeholder colour each field actually renders. jsdom has no
 * `::placeholder` computed style, so this runs in Chromium. Expected colours
 * come from the token CSS variables, never hand-written values.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/combobox';
import '@ghds/web-components/command';
import '@ghds/web-components/input';
import '@ghds/web-components/input-group';
import '@ghds/web-components/select';
import '@ghds/web-components/textarea';
import { afterEach, describe, expect, it, vi } from 'vitest';

type Upgraded = HTMLElement & { updateComplete: Promise<boolean> };

async function render(markup: string, selector: string): Promise<Upgraded> {
  document.body.innerHTML = markup;
  const el = document.querySelector(selector) as Upgraded;
  await el.updateComplete;
  return el;
}

/** The computed colour a CSS variable resolves to, through a probe element. */
function tokenColor(variable: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${variable})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

function placeholderOf(field: Element): { color: string; opacity: string } {
  const style = getComputedStyle(field, '::placeholder');
  return { color: style.color, opacity: style.opacity };
}

function shadowField(host: Element, selector: string): Element {
  const field = host.shadowRoot?.querySelector(selector);
  if (!field) {
    throw new Error(`${selector} not rendered`);
  }
  return field;
}

describe('placeholder colour in Chromium (GHD-108)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each([
    ['gh-input', '<gh-input placeholder="x"></gh-input>', 'input', '--comp-input-text-placeholder'],
    [
      'disabled gh-input',
      '<gh-input placeholder="x" disabled></gh-input>',
      'input',
      '--comp-input-text-disabled',
    ],
    [
      'gh-textarea',
      '<gh-textarea placeholder="x"></gh-textarea>',
      'textarea',
      '--comp-textarea-text-placeholder',
    ],
    [
      'disabled gh-textarea',
      '<gh-textarea placeholder="x" disabled></gh-textarea>',
      'textarea',
      '--comp-textarea-text-disabled',
    ],
    [
      'gh-combobox',
      '<gh-combobox placeholder="x"></gh-combobox>',
      'input',
      '--comp-combobox-text-placeholder',
    ],
    [
      'disabled gh-combobox',
      '<gh-combobox placeholder="x" disabled></gh-combobox>',
      'input',
      '--comp-combobox-text-disabled',
    ],
    [
      'gh-command',
      '<gh-command placeholder="x"></gh-command>',
      '.search',
      '--comp-command-input-placeholder',
    ],
  ])('paints the %s placeholder with its token', async (_name, markup, selector, variable) => {
    const tag = markup.slice(1, markup.indexOf(' '));
    const host = await render(markup, tag);
    expect(placeholderOf(shadowField(host, selector))).toEqual({
      color: tokenColor(variable),
      opacity: '1',
    });
  });

  it.each([
    [
      'an enabled group',
      '<gh-input-group><input placeholder="x"></gh-input-group>',
      '--comp-inputGroup-text-placeholder',
    ],
    [
      // `disabled` on the group disables the slotted input too (GHD-111).
      'a disabled group',
      '<gh-input-group disabled><input placeholder="x"></gh-input-group>',
      '--comp-inputGroup-text-disabled',
    ],
    [
      'a disabled slotted input',
      '<gh-input-group><input placeholder="x" disabled></gh-input-group>',
      '--comp-inputGroup-text-disabled',
    ],
  ])('paints the input slotted into %s with its token', async (_name, markup, variable) => {
    await render(markup, 'gh-input-group');
    const input = document.querySelector('gh-input-group > input');
    if (!input) {
      throw new Error('slotted input missing');
    }
    expect(placeholderOf(input)).toEqual({ color: tokenColor(variable), opacity: '1' });
  });

  it.each([
    ['', '--comp-select-trigger-text-placeholder'],
    ['disabled', '--comp-select-trigger-text-disabled'],
  ])('paints the gh-select placeholder with its token (%s)', async (attribute, variable) => {
    const host = await render(`<gh-select placeholder="x" ${attribute}></gh-select>`, 'gh-select');
    const placeholder = shadowField(host, '.placeholder');
    expect(placeholder.textContent).toBe('x');
    expect(getComputedStyle(placeholder).color).toBe(tokenColor(variable));
  });

  it('tells the placeholder and disabled tokens apart, so the cases above can fail', () => {
    expect(tokenColor('--comp-input-text-placeholder')).not.toBe(
      tokenColor('--comp-input-text-disabled'),
    );
  });
});

/**
 * GHD-112: Safari builds from before February 2026 ignore
 * `::slotted(input)::placeholder`. Chromium supports it, so these tests report it
 * as unsupported and take the group's own shadow styles away: only the fallback
 * rules are left to paint the placeholder.
 */
describe('gh-input-group placeholder fallback (GHD-112)', () => {
  const initialSheets = [...document.adoptedStyleSheets];

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
    document.adoptedStyleSheets = initialSheets;
    document.documentElement.removeAttribute('data-theme');
  });

  async function renderInput(markup: string): Promise<Element> {
    const group = await render(markup, 'gh-input-group');
    if (group.shadowRoot) {
      group.shadowRoot.adoptedStyleSheets = [];
    }
    return group.querySelector('input') as Element;
  }

  function reportUnsupported(): void {
    vi.spyOn(CSS, 'supports').mockReturnValue(false);
  }

  it.each([
    ['an enabled', 'light', '', 'placeholder'],
    ['a disabled', 'light', 'disabled', 'disabled'],
    ['an enabled', 'dark', '', 'placeholder'],
    ['a disabled', 'dark', 'disabled', 'disabled'],
  ])('paints the input of %s group with its %s token', async (_name, theme, attribute, token) => {
    document.documentElement.setAttribute('data-theme', theme);
    reportUnsupported();
    const input = await renderInput(
      `<gh-input-group ${attribute}><input placeholder="x"></gh-input-group>`,
    );
    expect(placeholderOf(input)).toEqual({
      color: tokenColor(`--comp-inputGroup-text-${token}`),
      opacity: '1',
    });
  });

  it.each(['input::placeholder', '::placeholder'])(
    "lets the page's own %s rule win",
    async (selector) => {
      reportUnsupported();
      const input = await renderInput(
        `<style>${selector} { color: rgb(1, 2, 3); opacity: 0.5; }</style><gh-input-group><input placeholder="x"></gh-input-group>`,
      );
      expect(placeholderOf(input)).toEqual({ color: 'rgb(1, 2, 3)', opacity: '0.5' });
    },
  );

  it('adds no document styles in a browser that supports the slotted rule', async () => {
    await renderInput('<gh-input-group><input placeholder="x"></gh-input-group>');
    expect(document.adoptedStyleSheets).toEqual(initialSheets);
  });
});
