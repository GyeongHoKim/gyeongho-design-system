import { afterEach, describe, expect, it } from 'vitest';
import { GhSwitch } from '../components/switch.js';
import { computedSketchFill, contrast, tokenColor } from './computed-fill.js';
import { cleanup, mount, setSize } from './fixture.js';

function toggle(el: GhSwitch): void {
  const input = el.shadowRoot?.querySelector('input');
  if (!input) {
    throw new Error('input not rendered');
  }
  input.checked = !input.checked;
  input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
}

describe('gh-switch', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-switch')).toBe(GhSwitch);
  });

  it('renders a native checkbox input with role=switch', async () => {
    const el = await mount(new GhSwitch());
    const input = el.shadowRoot?.querySelector('input');
    expect(input?.type).toBe('checkbox');
    expect(input?.getAttribute('role')).toBe('switch');
  });

  it('keeps aria-checked in sync with the checked state', async () => {
    const el = await mount(new GhSwitch());
    const input = el.shadowRoot?.querySelector('input');
    expect(input?.getAttribute('aria-checked')).toBe('false');
    toggle(el);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('input')?.getAttribute('aria-checked')).toBe('true');
  });

  it('associates a visible label with the input', async () => {
    const el = await mount(new GhSwitch());
    el.label = 'Notifications';
    await el.updateComplete;
    const label = el.shadowRoot?.querySelector('label');
    const input = el.shadowRoot?.querySelector('input');
    expect(label?.getAttribute('for')).toBe(input?.id);
  });

  it('toggles checked and emits change', async () => {
    const el = await mount(new GhSwitch());
    expect(el.checked).toBe(false);
    toggle(el);
    expect(el.checked).toBe(true);
  });

  it('is form-associated (resolves its owning form)', async () => {
    const form = document.createElement('form');
    const el = new GhSwitch();
    el.name = 'notifications';
    form.append(el);
    document.body.append(form);
    await el.updateComplete;
    expect(el.form).toBe(form);
  });

  it('clears checked via the form reset callback', async () => {
    const el = await mount(new GhSwitch());
    toggle(el);
    expect(el.checked).toBe(true);
    el.formResetCallback();
    await el.updateComplete;
    expect(el.checked).toBe(false);
  });

  it('mirrors the form-disabled callback to the disabled property', async () => {
    const el = await mount(new GhSwitch());
    el.formDisabledCallback(true);
    await el.updateComplete;
    expect(el.disabled).toBe(true);
  });

  it('draws a sketchy track once sized', async () => {
    const el = await mount(new GhSwitch());
    await setSize(el, 48, 24);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length).toBeGreaterThan(0);
  });

  it('renders the thumb on the opposite side once checked', async () => {
    const el = await mount(new GhSwitch());
    await setSize(el, 48, 24);
    const thumbOff = el.shadowRoot?.querySelector('.thumb path')?.getAttribute('d');
    toggle(el);
    await el.updateComplete;
    const thumbOn = el.shadowRoot?.querySelector('.thumb path')?.getAttribute('d');
    expect(thumbOn).not.toBe(thumbOff);
  });

  // GHD-98: the thumb follows the state like the track, so the off thumb keeps
  // 3:1 against the off track in each theme and the on thumb against the filled track.
  describe('thumb colour (GHD-98)', () => {
    const cssText = (): string =>
      ([GhSwitch.styles] as unknown[])
        .flat(Infinity)
        .map((r) => (r as { cssText: string }).cssText)
        .join('\n');

    /** Index of the rule `selector { ... }` that paints the thumb with `token`. */
    const thumbRule = (selector: string, token: string): number => {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const match = new RegExp(
        `${escaped}\\s*\\{[^}]*fill:\\s*var\\(--comp-switch-thumb-color-${token}\\)[^}]*stroke:\\s*var\\(--comp-switch-thumb-color-${token}\\)`,
      ).exec(cssText());
      return match ? match.index : -1;
    };

    it('paints the off thumb with the default thumb token', () => {
      expect(thumbRule('.thumb path', 'default')).toBeGreaterThanOrEqual(0);
    });

    it('paints the on thumb with the checked thumb token', () => {
      expect(thumbRule(':host([checked]) .thumb path', 'checked')).toBeGreaterThanOrEqual(0);
    });

    it('lets the disabled thumb win over the checked thumb', () => {
      const checked = thumbRule(':host([checked]) .thumb path', 'checked');
      const disabled = thumbRule(':host([disabled]) .thumb path', 'disabled');
      expect(checked).toBeGreaterThanOrEqual(0);
      expect(disabled).toBeGreaterThan(checked);
    });
  });
  // GHD-98: `solid()` hands back one closed ring per contour, which the base
  // `.sketch-fill` rule only strokes with a thin line, so the track interior
  // stayed transparent and the thumb sat on the page (the white on thumb was
  // 1:1 on a white surface) instead of on the comp.switch.bg.* colour the token
  // contrast validation checks.
  describe('computed track fill (GHD-98)', () => {
    const cases = [
      { state: 'off', checked: false, bg: 'off', thumb: 'default' },
      { state: 'on', checked: true, bg: 'on', thumb: 'checked' },
    ] as const;

    for (const theme of ['light', 'dark'] as const) {
      for (const { state, checked, bg, thumb } of cases) {
        it(`paints the ${state} track with its fill, thumb >= 3:1 (${theme})`, async () => {
          const el = await mount(new GhSwitch());
          el.seed = 1;
          el.checked = checked;
          await setSize(el, 40, 24);
          await el.updateComplete;
          expect(
            el.shadowRoot?.querySelectorAll('.track path.sketch-fill').length ?? 0,
          ).toBeGreaterThan(0);

          const fill = computedSketchFill(el, GhSwitch.styles, theme);
          expect(fill).toBe(tokenColor(`--comp-switch-bg-${bg}-default`, theme));
          expect(
            contrast(tokenColor(`--comp-switch-thumb-color-${thumb}`, theme), fill),
          ).toBeGreaterThanOrEqual(3);
        });
      }
    }
  });
});
