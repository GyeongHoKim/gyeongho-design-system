import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhButton } from '../components/button.js';
import { cleanup, mount, setSize, settle } from './fixture.js';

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

  describe('attributes from markup', () => {
    async function parse(markup: string): Promise<GhButton> {
      const host = document.createElement('div');
      host.innerHTML = markup;
      document.body.append(host);
      const el = host.querySelector('gh-button');
      if (!(el instanceof GhButton)) throw new Error('gh-button did not upgrade');
      await el.updateComplete;
      return el;
    }

    it('observes its own reactive attributes as well as forwarded ARIA', () => {
      const observed = GhButton.observedAttributes;
      for (const name of ['variant', 'type', 'disabled', 'href', 'target', 'rel', 'seed']) {
        expect(observed).toContain(name);
      }
      expect(observed).toContain('aria-label');
    });

    it('disables the inner button from a parsed disabled attribute', async () => {
      const el = await parse('<gh-button disabled>Hi</gh-button>');
      expect(el.disabled).toBe(true);
      expect(el.shadowRoot?.querySelector('button')?.disabled).toBe(true);
    });

    it('renders a link from parsed href / target / rel attributes', async () => {
      const el = await parse('<gh-button href="/x" target="_blank" rel="noopener">Hi</gh-button>');
      const anchor = el.shadowRoot?.querySelector('a');
      expect(anchor?.getAttribute('href')).toBe('/x');
      expect(anchor?.getAttribute('target')).toBe('_blank');
      expect(anchor?.getAttribute('rel')).toBe('noopener');
    });

    it('reads type="submit" from markup', async () => {
      const el = await parse('<gh-button type="submit">Go</gh-button>');
      expect(el.type).toBe('submit');
    });

    it('follows attribute changes after upgrade', async () => {
      const el = await parse('<gh-button>Hi</gh-button>');
      el.setAttribute('variant', 'danger');
      el.toggleAttribute('disabled', true);
      await el.updateComplete;
      expect(el.variant).toBe('danger');
      expect(el.shadowRoot?.querySelector('button')?.disabled).toBe(true);
      el.removeAttribute('disabled');
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('button')?.disabled).toBe(false);
    });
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

    it('forwards ARIA state attributes from the host to the inner <button>', async () => {
      const el = new GhButton();
      el.setAttribute('aria-expanded', 'false');
      el.setAttribute('aria-haspopup', 'menu');
      el.setAttribute('aria-pressed', 'true');
      await mount(el);
      const button = el.shadowRoot?.querySelector('button');
      expect(button?.getAttribute('aria-expanded')).toBe('false');
      expect(button?.getAttribute('aria-haspopup')).toBe('menu');
      expect(button?.getAttribute('aria-pressed')).toBe('true');

      el.setAttribute('aria-expanded', 'true');
      el.removeAttribute('aria-pressed');
      await el.updateComplete;
      expect(button?.getAttribute('aria-expanded')).toBe('true');
      expect(button?.hasAttribute('aria-pressed')).toBe(false);
    });

    it('forwards aria-current to the inner <a> in link mode', async () => {
      const el = new GhButton();
      el.href = '/en/';
      el.setAttribute('aria-current', 'page');
      await mount(el);
      expect(el.shadowRoot?.querySelector('a')?.getAttribute('aria-current')).toBe('page');
    });

    it('links the inner control to aria-controls / aria-describedby targets by element reference', async () => {
      const menu = document.createElement('div');
      menu.id = 'menu';
      const hint = document.createElement('p');
      hint.id = 'hint';
      document.body.append(menu, hint);
      const el = new GhButton();
      el.setAttribute('aria-controls', 'menu');
      el.setAttribute('aria-describedby', 'hint missing');
      await mount(el);
      const button = el.shadowRoot?.querySelector('button') as HTMLButtonElement & {
        ariaControlsElements?: readonly Element[] | null;
        ariaDescribedByElements?: readonly Element[] | null;
      };
      expect(button.ariaControlsElements).toEqual([menu]);
      expect(button.ariaDescribedByElements).toEqual([hint]);

      el.removeAttribute('aria-controls');
      await el.updateComplete;
      expect(button.ariaControlsElements ?? null).toBeNull();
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

  describe('as a light-DOM link (slotted <a href>, GHD-71)', () => {
    const withAnchor = (markup = '<a href="/getting-started/">Get Started</a>'): GhButton => {
      const el = new GhButton();
      el.innerHTML = markup;
      return el;
    };

    it('uses the slotted anchor as the only control, rendering no shadow <button> or <a>', async () => {
      const el = await mount(withAnchor());
      expect(el.shadowRoot?.querySelector('button')).toBeNull();
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      const anchor = el.querySelector('a');
      expect(anchor?.getAttribute('href')).toBe('/getting-started/');
      // The anchor stays in light DOM, slotted into the label.
      expect(anchor?.assignedSlot).toBe(el.shadowRoot?.querySelector('.label slot'));
    });

    it('never nests a shadow anchor around the slotted one, even when href is set', async () => {
      const el = withAnchor();
      el.href = '/elsewhere/';
      await mount(el);
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      expect(el.shadowRoot?.querySelector('button')).toBeNull();
    });

    it('treats an anchor without href as plain label content', async () => {
      const el = await mount(withAnchor('<a>Not a link</a>'));
      expect(el.shadowRoot?.querySelector('button')).not.toBeNull();
    });

    it('switches to link mode when an anchor is slotted after the first render', async () => {
      const el = await mount(new GhButton());
      expect(el.shadowRoot?.querySelector('button')).not.toBeNull();
      el.innerHTML = '<a href="/x/">Go</a>';
      el.shadowRoot?.querySelector('slot')?.dispatchEvent(new Event('slotchange'));
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('button')).toBeNull();
    });

    it('follows a slotted anchor gaining or losing href after render', async () => {
      const el = await mount(withAnchor('<a>Go</a>'));
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      expect(el.shadowRoot?.querySelector('button')).not.toBeNull();
      // An attribute change does not reassign the slot, so no slotchange fires.
      anchor.setAttribute('href', '/x/');
      await settle(el);
      expect(el.linkMode).toBe(true);
      expect(el.shadowRoot?.querySelector('button')).toBeNull();
      anchor.removeAttribute('href');
      await settle(el);
      expect(el.linkMode).toBe(false);
      expect(el.shadowRoot?.querySelector('button')).not.toBeNull();
    });

    it('styles the slotted anchor from button tokens, with a focus ring', () => {
      const css = ([GhButton.styles] as unknown[])
        .flat(Infinity)
        .map((r) => (r as { cssText: string }).cssText)
        .join('\n');
      expect(css).toMatch(/::slotted\(a\)[^{]*{[^}]*var\(--comp-button-padding-vertical\)/);
      expect(css).toMatch(/::slotted\(a:focus-visible\)[^{]*{[^}]*var\(--comp-button-focus-ring\)/);
    });

    it('blocks a disabled link but keeps it focusable, like React Button asChild', async () => {
      const el = await mount(withAnchor());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      el.disabled = true;
      await el.updateComplete;
      expect(anchor.getAttribute('aria-disabled')).toBe('true');
      // Stays in the tab order so assistive technology can still discover it.
      expect(anchor.hasAttribute('tabindex')).toBe(false);
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      anchor.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      const middle = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
      anchor.dispatchEvent(middle);
      expect(middle.defaultPrevented).toBe(true);

      el.disabled = false;
      await el.updateComplete;
      expect(anchor.hasAttribute('aria-disabled')).toBe(false);
      const enabledClick = new MouseEvent('click', { bubbles: true, cancelable: true });
      anchor.addEventListener('click', (e) => e.preventDefault(), { once: true });
      let reached = false;
      el.addEventListener('click', () => {
        reached = true;
      });
      anchor.dispatchEvent(enabledClick);
      expect(reached).toBe(true);
    });

    it("restores the consumer's own tabindex and aria-disabled after a disable/enable cycle", async () => {
      const el = await mount(withAnchor('<a href="/x/" tabindex="0" aria-disabled="false">Go</a>'));
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      el.disabled = true;
      await el.updateComplete;
      expect(anchor.getAttribute('aria-disabled')).toBe('true');
      expect(anchor.getAttribute('tabindex')).toBe('0');
      el.disabled = false;
      await el.updateComplete;
      expect(anchor.getAttribute('aria-disabled')).toBe('false');
      expect(anchor.getAttribute('tabindex')).toBe('0');
    });

    it('forwards click() to the slotted anchor', async () => {
      const el = await mount(withAnchor('<a href="#target">Go</a>'));
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      let clicked: EventTarget | null = null;
      anchor.addEventListener('click', (event) => {
        clicked = event.target;
        event.preventDefault();
      });
      el.click();
      expect(clicked).toBe(anchor);
    });

    it('never wraps a light-DOM link in a shadow <a> or <button>, even next to a sibling', async () => {
      const el = withAnchor('<a href="/inner/">Go</a><span>!</span>');
      el.href = '/outer/';
      await mount(el);
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      expect(el.shadowRoot?.querySelector('button')).toBeNull();
      expect(el.linkMode).toBe(true);
      // Disabling still marks and blocks that link, as for a sole-child link.
      el.disabled = true;
      await el.updateComplete;
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      expect(anchor.getAttribute('aria-disabled')).toBe('true');
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      anchor.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('reconciles link mode after reconnecting when the anchor changed while detached', async () => {
      const el = await mount(withAnchor('<a>Go</a>'));
      expect(el.shadowRoot?.querySelector('button')).not.toBeNull();
      el.remove();
      el.querySelector('a')?.setAttribute('href', '/x/');
      document.body.append(el);
      await settle(el);
      expect(el.linkMode).toBe(true);
      expect(el.shadowRoot?.querySelector('button')).toBeNull();
    });
  });

  describe('ARIA reference targets (GHD-67)', () => {
    type RefControl = HTMLElement & { ariaDescribedByElements?: readonly Element[] | null };

    it('picks up a described-by target inserted after the button rendered', async () => {
      const el = new GhButton();
      el.setAttribute('aria-describedby', 'later-hint');
      await mount(el);
      const button = el.shadowRoot?.querySelector('button') as RefControl;
      expect(button.ariaDescribedByElements ?? null).toBeNull();
      const hint = document.createElement('p');
      hint.id = 'later-hint';
      document.body.append(hint);
      await settle(el);
      expect(button.ariaDescribedByElements?.[0]).toBe(hint);
    });

    it('follows a target replaced by a new element with the same id', async () => {
      const first = document.createElement('p');
      first.id = 'swap-hint';
      document.body.append(first);
      const el = new GhButton();
      el.setAttribute('aria-describedby', 'swap-hint');
      await mount(el);
      const button = el.shadowRoot?.querySelector('button') as RefControl;
      expect(button.ariaDescribedByElements?.[0]).toBe(first);
      const second = document.createElement('p');
      second.id = 'swap-hint';
      first.replaceWith(second);
      await settle(el);
      // Identity, not deep equality: both paragraphs serialise the same.
      expect(button.ariaDescribedByElements?.length).toBe(1);
      expect(button.ariaDescribedByElements?.[0]).toBe(second);
      second.remove();
      await settle(el);
      expect(button.ariaDescribedByElements ?? null).toBeNull();
    });
  });
});
