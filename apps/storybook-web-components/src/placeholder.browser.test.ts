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
import '@ghds/web-components/textarea';
import { afterEach, describe, expect, it } from 'vitest';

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
      // `disabled` on the group leaves the slotted input editable, so it keeps the 4.5:1 token.
      'a disabled group, while the input itself stays enabled,',
      '<gh-input-group disabled><input placeholder="x"></gh-input-group>',
      '--comp-inputGroup-text-placeholder',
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

  it('tells the placeholder and disabled tokens apart, so the cases above can fail', () => {
    expect(tokenColor('--comp-input-text-placeholder')).not.toBe(
      tokenColor('--comp-input-text-disabled'),
    );
  });
});
