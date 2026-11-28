import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhButton } from '../components/button.js';
import { cleanup, mount, setSize } from './fixture.js';

describe('gh-button', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-button')).toBe(GhButton);
  });

  it('renders a real <button> exposing the slotted label', async () => {
    const el = await mount(new GhButton());
    el.textContent = 'Save';
    await el.updateComplete;
    const button = el.shadowRoot?.querySelector('button');
    expect(button).not.toBeNull();
    expect(el.textContent).toBe('Save');
  });

  it('exposes an implicit button role', async () => {
    const el = await mount(new GhButton());
    expect(el.shadowRoot?.querySelector('button')).not.toBeNull();
  });

  it('reflects the variant attribute', async () => {
    const el = await mount(new GhButton());
    el.variant = 'danger';
    await el.updateComplete;
    expect(el.getAttribute('variant')).toBe('danger');
  });

  it('fires click when activated', async () => {
    const el = await mount(new GhButton());
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    el.shadowRoot?.querySelector('button')?.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not emit click when disabled', async () => {
    const el = await mount(new GhButton());
    el.disabled = true;
    await el.updateComplete;
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    el.shadowRoot?.querySelector('button')?.click();
    expect(onClick).not.toHaveBeenCalled();
    expect(el.shadowRoot?.querySelector('button')?.disabled).toBe(true);
  });

  it('requests submit on the associated form when type="submit"', async () => {
    const form = document.createElement('form');
    const el = new GhButton();
    el.type = 'submit';
    form.append(el);
    document.body.append(form);
    await el.updateComplete;
    const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
    el.shadowRoot?.querySelector('button')?.click();
    expect(requestSubmit).toHaveBeenCalledTimes(1);
  });

  it('exposes its owning form like a native button', async () => {
    const form = document.createElement('form');
    const el = new GhButton();
    form.append(el);
    document.body.append(form);
    await el.updateComplete;
    expect(el.form).toBe(form);
    form.remove();
  });

  it('draws a sketchy outline once sized', async () => {
    const el = await mount(new GhButton());
    await setSize(el, 140, 44);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length).toBeGreaterThan(0);
  });

  describe('filled variants (GHD-77)', () => {
    const cssText = (): string =>
      ([GhButton.styles] as unknown[])
        .flat(Infinity)
        .map((r) => (r as { cssText: string }).cssText)
        .join('\n');

    it('draws a solid fill region behind the label once sized', async () => {
      const el = await mount(new GhButton());
      await setSize(el, 120, 40);
      expect(el.shadowRoot?.querySelectorAll('path.sketch-fill').length ?? 0).toBeGreaterThan(0);
    });

    it('paints the fill region as a filled area, not a thin outline', () => {
      expect(cssText()).toMatch(
        /\.sketch-fill\s*\{[^}]*fill:\s*var\(--ghds-sketch-fill-color[^}]*stroke:\s*none/,
      );
    });

    it('fills primary with comp.button.bg.primary and labels it with comp.button.text.primary', () => {
      const css = cssText();
      expect(css).toMatch(
        /:host\s*\{[^}]*color:\s*var\(--comp-button-text-primary\)[^}]*--ghds-sketch-fill-color:\s*var\(--comp-button-bg-primary-default\)/,
      );
      expect(css).toContain('var(--comp-button-bg-primary-hover)');
      expect(css).toContain('var(--comp-button-bg-primary-active)');
      expect(css).toContain('var(--comp-button-stroke-primary)');
    });

    it('fills danger with comp.button.bg.danger and comp.button.text.danger', () => {
      const css = cssText();
      expect(css).toContain('var(--comp-button-bg-danger-default)');
      expect(css).toContain('var(--comp-button-text-danger)');
      expect(css).toContain('var(--comp-button-stroke-danger)');
    });

    it('keeps neutral outline-only at rest, like the React Button', () => {
      const css = cssText();
      expect(css).toContain('var(--comp-button-text-neutral)');
      expect(css).toContain('var(--comp-button-stroke-neutral)');
      expect(css).toContain('var(--comp-button-bg-neutral-hover)');
      expect(css).not.toContain('var(--comp-button-bg-neutral-default)');
    });

    it('uses the disabled button tokens when disabled', () => {
      const css = cssText();
      expect(css).toContain('var(--comp-button-text-disabled)');
      expect(css).toContain('var(--comp-button-bg-primary-disabled)');
    });

    it('never colours the label with a raw sys background token', () => {
      expect(cssText()).not.toMatch(/(^|[^-])color:\s*var\(--sys-color-bg-/m);
    });
  });

  describe('accessibility tree (GHD-67)', () => {
    const internalsOf = (el: GhButton): ElementInternals =>
      (el as unknown as { internals: ElementInternals }).internals;

    it('leaves the host role-less so the inner <button> is the only button', async () => {
      const el = await mount(new GhButton());
      expect(internalsOf(el).role).toBeNull();
      expect(el.hasAttribute('role')).toBe(false);
      expect(el.shadowRoot?.querySelectorAll('button').length).toBe(1);
    });

    it('does not expose aria-disabled on the role-less host', async () => {
      const el = await mount(new GhButton());
      el.disabled = true;
      await el.updateComplete;
      expect(internalsOf(el).ariaDisabled).toBeNull();
      expect(el.shadowRoot?.querySelector('button')?.disabled).toBe(true);
    });

    it('forwards the host aria-label to the inner <button>', async () => {
      const el = new GhButton();
      el.setAttribute('aria-label', 'Switch to dark mode');
      el.textContent = 'Dark Mode';
      await mount(el);
      expect(el.shadowRoot?.querySelector('button')?.getAttribute('aria-label')).toBe(
        'Switch to dark mode',
      );
    });

    it('keeps the forwarded aria-label in sync when it changes or is removed', async () => {
      const el = await mount(new GhButton());
      expect(el.shadowRoot?.querySelector('button')?.hasAttribute('aria-label')).toBe(false);
      el.setAttribute('aria-label', 'Switch to light mode');
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('button')?.getAttribute('aria-label')).toBe(
        'Switch to light mode',
      );
      el.removeAttribute('aria-label');
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('button')?.hasAttribute('aria-label')).toBe(false);
    });

    it('forwards the host aria-label to the inner <a> in link mode', async () => {
      const el = new GhButton();
      el.href = '/ko/';
      el.setAttribute('aria-label', 'View in Korean');
      await mount(el);
      const anchor = el.shadowRoot?.querySelector('a');
      expect(anchor?.getAttribute('aria-label')).toBe('View in Korean');
      expect(internalsOf(el).role).toBeNull();
    });
  });

  describe('as a link (href)', () => {
    it('renders an <a href> instead of a <button> when href is set', async () => {
      const el = await mount(new GhButton());
      el.href = '/ko/';
      await el.updateComplete;
      const anchor = el.shadowRoot?.querySelector('a');
      expect(anchor).not.toBeNull();
      expect(anchor?.getAttribute('href')).toBe('/ko/');
      expect(el.shadowRoot?.querySelector('button')).toBeNull();
    });

    it('exposes the slotted label inside the anchor', async () => {
      const el = new GhButton();
      el.href = '/ko/';
      el.textContent = '한국어';
      await mount(el);
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('a .label')).not.toBeNull();
      expect(el.textContent).toBe('한국어');
    });

    it('forwards target and rel to the anchor, omitting them when unset', async () => {
      const el = await mount(new GhButton());
      el.href = 'https://example.com/';
      el.target = '_blank';
      el.rel = 'noopener';
      await el.updateComplete;
      const anchor = el.shadowRoot?.querySelector('a');
      expect(anchor?.getAttribute('target')).toBe('_blank');
      expect(anchor?.getAttribute('rel')).toBe('noopener');

      const plain = await mount(new GhButton());
      plain.href = '/ko/';
      await plain.updateComplete;
      const plainAnchor = plain.shadowRoot?.querySelector('a');
      expect(plainAnchor?.hasAttribute('target')).toBe(false);
      expect(plainAnchor?.hasAttribute('rel')).toBe(false);
    });

    it('moves semantics to the inner <a> when it becomes a link', async () => {
      const el = await mount(new GhButton());
      expect(el.shadowRoot?.querySelector('button')).not.toBeNull();
      el.href = '/ko/';
      await el.updateComplete;
      // The link's role now comes from the inner <a>, not a host role="button".
      expect(el.shadowRoot?.querySelector('a')).not.toBeNull();
      expect(el.shadowRoot?.querySelector('button')).toBeNull();
    });

    it('still renders a <button> when disabled even if href is set', async () => {
      const el = await mount(new GhButton());
      el.href = '/ko/';
      el.disabled = true;
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      expect(el.shadowRoot?.querySelector('button')?.disabled).toBe(true);
    });

    it('reverts to a <button> when href is cleared', async () => {
      const el = await mount(new GhButton());
      el.href = '/ko/';
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('a')).not.toBeNull();
      el.href = undefined;
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      expect(el.shadowRoot?.querySelector('button')).not.toBeNull();
    });
  });
});
