import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GhInputGroup } from '../components/input-group.js';
import { cssTextOf, declares, paintsWithFullOpacity } from './css-rules.js';
import { cleanup, mount, setSize, settle } from './fixture.js';

describe('gh-input-group', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-input-group')).toBe(GhInputGroup);
  });

  it('renders a default slot inside the group box', async () => {
    const el = await mount(new GhInputGroup());
    el.innerHTML = '<input />';
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.group slot')).not.toBeNull();
    expect(el.querySelector('input')).not.toBeNull();
  });

  it('defaults to enabled and valid', async () => {
    const el = await mount(new GhInputGroup());
    expect(el.disabled).toBe(false);
    expect(el.invalid).toBe(false);
  });

  it('reflects disabled and invalid attributes', async () => {
    const el = await mount(new GhInputGroup());
    el.disabled = true;
    el.invalid = true;
    await el.updateComplete;
    expect(el.hasAttribute('disabled')).toBe(true);
    expect(el.hasAttribute('invalid')).toBe(true);
  });

  it('draws the sketch border box once measured', async () => {
    const el = await mount(new GhInputGroup());
    await setSize(el, 280, 40);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length ?? 0).toBeGreaterThan(0);
  });

  describe('placeholder colour (GHD-108)', () => {
    const css = cssTextOf(GhInputGroup.styles);

    it('paints `::slotted(input)::placeholder` with --comp-inputGroup-text-placeholder', () => {
      expect(
        paintsWithFullOpacity(
          css,
          '::slotted(input)::placeholder',
          '--comp-inputGroup-text-placeholder',
        ),
      ).toBe(true);
    });

    it('takes the disabled colour from the input itself, not from the group', () => {
      // The colour must follow the input's real state: anything still editable
      // keeps the 4.5:1 token.
      expect(css).not.toContain(':host([disabled]) ::slotted(input)::placeholder');
    });

    it('paints `::slotted(input:disabled)::placeholder` with --comp-inputGroup-text-disabled', () => {
      expect(
        paintsWithFullOpacity(
          css,
          '::slotted(input:disabled)::placeholder',
          '--comp-inputGroup-text-disabled',
        ),
      ).toBe(true);
    });
  });

  // jsdom paints nothing; apps/storybook-web-components/src/placeholder.browser.test.ts
  // checks the fallback colours in Chromium, with support reported as missing.
  describe('placeholder fallback for browsers without ::slotted()::placeholder (GHD-112)', () => {
    const fallbackStyles = (root: ParentNode = document): HTMLStyleElement[] => [
      ...root.querySelectorAll<HTMLStyleElement>('style[data-ghds-light-styles="gh-input-group"]'),
    ];
    const supports = vi.fn<(condition: string) => boolean>();

    beforeEach(() => {
      // jsdom has no `CSS`.
      vi.stubGlobal('CSS', { supports });
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      supports.mockReset();
      for (const style of fallbackStyles()) style.remove();
    });

    it('adds nothing to the document when the browser supports the slotted rule', async () => {
      supports.mockReturnValue(true);
      await mount(new GhInputGroup());
      expect(supports).toHaveBeenCalledWith('selector(::slotted(input)::placeholder)');
      expect(fallbackStyles()).toHaveLength(0);
    });

    it('adds nothing where support cannot be checked', async () => {
      vi.stubGlobal('CSS', undefined);
      await mount(new GhInputGroup());
      expect(fallbackStyles()).toHaveLength(0);
    });

    it('adds the rules to the document once for every group', async () => {
      supports.mockReturnValue(false);
      await mount(new GhInputGroup());
      await mount(new GhInputGroup());
      const styles = fallbackStyles();
      expect(styles).toHaveLength(1);
      const layered = styles[0]?.textContent ?? '';
      // In a cascade layer, so any unlayered rule of the page wins.
      expect(layered.trim()).toMatch(/^@layer gh-input-group \{/);
      const css = layered.slice(layered.indexOf('{') + 1);
      expect(
        paintsWithFullOpacity(
          css,
          'gh-input-group > input::placeholder',
          '--comp-inputGroup-text-placeholder',
        ),
      ).toBe(true);
      expect(
        paintsWithFullOpacity(
          css,
          'gh-input-group > input:disabled::placeholder',
          '--comp-inputGroup-text-disabled',
        ),
      ).toBe(true);
    });

    it('adds the rules to the shadow root that renders the group', async () => {
      supports.mockReturnValue(false);
      const host = document.createElement('div');
      document.body.append(host);
      const shadow = host.attachShadow({ mode: 'open' });
      const el = new GhInputGroup();
      shadow.append(el);
      await el.updateComplete;
      expect(fallbackStyles(shadow)).toHaveLength(1);
      expect(fallbackStyles()).toHaveLength(0);
    });
  });

  describe('disabling the slotted input (GHD-111)', () => {
    async function group(markup: string, disabled: boolean): Promise<GhInputGroup> {
      const el = new GhInputGroup();
      el.innerHTML = markup;
      el.disabled = disabled;
      await mount(el);
      await settle(el);
      return el;
    }

    function inputOf(root: ParentNode): HTMLInputElement {
      const input = root.querySelector('input');
      if (!input) {
        throw new Error('input missing');
      }
      return input;
    }

    it('disables the input when the group starts disabled', async () => {
      const el = await group('<span>@</span><input />', true);
      expect(inputOf(el).disabled).toBe(true);
    });

    it('leaves the input enabled in an enabled group', async () => {
      const el = await group('<input />', false);
      expect(inputOf(el).hasAttribute('disabled')).toBe(false);
    });

    it('follows the group when it is disabled and enabled again', async () => {
      const el = await group('<input />', false);
      el.disabled = true;
      await settle(el);
      expect(inputOf(el).disabled).toBe(true);
      el.disabled = false;
      await settle(el);
      expect(inputOf(el).hasAttribute('disabled')).toBe(false);
    });

    it("keeps the consumer's own disabled when the group is enabled again", async () => {
      const el = await group('<input disabled />', true);
      expect(inputOf(el).getAttribute('disabled')).toBe('');
      el.disabled = false;
      await settle(el);
      expect(inputOf(el).disabled).toBe(true);
    });

    it('keeps a disabled the consumer sets while the group is disabled', async () => {
      const el = await group('<input />', true);
      inputOf(el).disabled = true;
      await settle(el);
      el.disabled = false;
      await settle(el);
      expect(inputOf(el).disabled).toBe(true);
    });

    it('disables the input again when the consumer enables it in a disabled group', async () => {
      const el = await group('<input disabled />', true);
      inputOf(el).disabled = false;
      await settle(el);
      expect(inputOf(el).disabled).toBe(true);
      el.disabled = false;
      await settle(el);
      expect(inputOf(el).disabled).toBe(false);
    });

    it('disables an input added later', async () => {
      const el = await group('<span>@</span>', true);
      el.append(document.createElement('input'));
      await settle(el);
      expect(inputOf(el).disabled).toBe(true);
    });

    it('enables an input that leaves the group', async () => {
      const el = await group('<input />', true);
      const input = inputOf(el);
      expect(input.disabled).toBe(true);
      document.body.append(input);
      await settle(el);
      expect(input.hasAttribute('disabled')).toBe(false);
      // The group no longer watches it either.
      input.disabled = true;
      input.disabled = false;
      await settle(el);
      expect(input.hasAttribute('disabled')).toBe(false);
    });

    it('keeps an input disabled when it moves between two disabled groups', async () => {
      const from = await group('<input />', true);
      const to = await group('', true);
      const input = inputOf(from);
      to.append(input);
      await settle(from);
      await settle(to);
      expect(input.disabled).toBe(true);
      to.disabled = false;
      await settle(to);
      expect(input.hasAttribute('disabled')).toBe(false);
    });

    it('releases an input removed while the group was detached', async () => {
      const el = await group('<input />', true);
      const input = inputOf(el);
      expect(input.disabled).toBe(true);
      el.remove();
      input.remove();
      document.body.append(el);
      await settle(el);
      expect(input.hasAttribute('disabled')).toBe(false);
    });

    it('releases an input moved out of a group that stays detached', async () => {
      const el = await group('<input />', true);
      const input = inputOf(el);
      el.remove();
      document.body.append(input);
      await settle(el);
      expect(input.hasAttribute('disabled')).toBe(false);
    });

    it('enables the input of a cloned group', async () => {
      const el = await group('<input />', true);
      const clone = el.cloneNode(true) as GhInputGroup;
      await mount(clone);
      await settle(clone);
      expect(inputOf(clone).disabled).toBe(true);
      clone.disabled = false;
      await settle(clone);
      expect(inputOf(clone).disabled).toBe(false);
      expect(inputOf(el).disabled).toBe(true);
    });

    it('leaves addon controls enabled, as on React', async () => {
      const el = await group(
        '<input /><button>Go</button><span><input id="nested" /></span>',
        true,
      );
      expect(el.querySelector('button')?.disabled).toBe(false);
      expect(el.querySelector<HTMLInputElement>('#nested')?.disabled).toBe(false);
    });

    it('paints the value of a disabled input with --comp-inputGroup-text-disabled', () => {
      expect(
        declares(
          cssTextOf(GhInputGroup.styles),
          '::slotted(input:disabled)',
          'color',
          '--comp-inputGroup-text-disabled',
        ),
      ).toBe(true);
    });
  });
});
