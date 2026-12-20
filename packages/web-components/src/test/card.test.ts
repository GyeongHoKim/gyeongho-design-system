import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhCard } from '../components/card.js';
import { cssTextOf } from './css-rules.js';
import { cleanup, mount, setSize, settle } from './fixture.js';
import { internalsOf } from './internals.js';

interface SurfaceState {
  /** The paper wraps a slotted anchor, which fills the whole card. */
  link: boolean;
  /** The title link's overlay stretches across the paper. */
  stretched: boolean;
  /** The paper draws the keyboard focus ring for its link. */
  ring: boolean;
}

/** The link state the shadow paper is drawn in. */
function surfaceState(el: GhCard): SurfaceState {
  const paper = el.shadowRoot?.querySelector('.content');
  if (!paper) {
    throw new Error('gh-card rendered no .content surface');
  }
  return {
    link: paper.classList.contains('link'),
    stretched: paper.classList.contains('stretched'),
    ring: paper.classList.contains('focus-visible'),
  };
}

describe('gh-card', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-card')).toBe(GhCard);
  });

  it('renders slotted content inside the surface', async () => {
    const el = await mount(new GhCard());
    el.innerHTML = '<p>Body</p>';
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.content slot')).not.toBeNull();
    expect(el.textContent).toContain('Body');
  });

  it('renders a named title slot before the default slot', async () => {
    const el = await mount(new GhCard());
    el.innerHTML = '<h3 slot="title">Heading</h3><p>Body</p>';
    await el.updateComplete;
    const titleSlot = el.shadowRoot?.querySelector<HTMLSlotElement>('.body slot[name="title"]');
    const defaultSlot = el.shadowRoot?.querySelector<HTMLSlotElement>('.body slot:not([name])');
    expect(titleSlot).not.toBeNull();
    expect(defaultSlot).not.toBeNull();
    expect(titleSlot?.assignedElements().map((n) => n.textContent)).toEqual(['Heading']);
    expect(defaultSlot?.assignedElements().map((n) => n.textContent)).toEqual(['Body']);
    if (titleSlot && defaultSlot) {
      expect(
        titleSlot.compareDocumentPosition(defaultSlot) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it.each(['sticky', 'lined'] as const)(
    'keeps the title slot on the %s variant with a fastener',
    async (variant) => {
      const el = await mount(new GhCard());
      el.variant = variant;
      el.fastener = 'pin';
      el.innerHTML = '<span slot="title">Heading</span>';
      await el.updateComplete;
      const titleSlot = el.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="title"]');
      expect(titleSlot?.assignedElements()).toHaveLength(1);
      expect(el.shadowRoot?.querySelector('.fastener-pin')).not.toBeNull();
    },
  );

  it('draws only an outline when flat (no shadow paths)', async () => {
    const el = await mount(new GhCard());
    await setSize(el, 240, 160);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length).toBeGreaterThan(0);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-shadow').length).toBe(0);
  });

  it('emits sketch shadow paths when elevated', async () => {
    const el = await mount(new GhCard());
    el.elevated = true;
    await el.updateComplete;
    await setSize(el, 240, 160);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-shadow').length).toBeGreaterThan(0);
  });

  it('reflects the elevated attribute', async () => {
    const el = await mount(new GhCard());
    el.elevated = true;
    await el.updateComplete;
    expect(el.hasAttribute('elevated')).toBe(true);
  });

  it('exposes a plain labelled card as a named group', async () => {
    const el = await mount(new GhCard());
    el.label = 'Profile';
    await el.updateComplete;
    expect(internalsOf(el).role).toBe('group');
    expect(internalsOf(el).ariaLabel).toBe('Profile');
    el.label = '';
    await el.updateComplete;
    expect(internalsOf(el).role).toBeNull();
    expect(internalsOf(el).ariaLabel).toBeNull();
  });

  describe('link mode', () => {
    const cssText = (): string => cssTextOf(GhCard.styles);

    it('renders a div surface and no anchor by default', async () => {
      const el = await mount(new GhCard());
      expect(el.shadowRoot?.querySelector('div.content')).not.toBeNull();
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
    });

    it('treats an empty href as no link', async () => {
      const el = await mount(new GhCard());
      el.href = '';
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
    });

    it('renders the surface as a real anchor with href, target and rel', async () => {
      const el = await mount(new GhCard());
      el.href = '/docs/card';
      el.target = '_blank';
      el.rel = 'noopener';
      el.innerHTML = '<h3 slot="title">Docs</h3><p>Body</p>';
      await el.updateComplete;
      const anchor = el.shadowRoot?.querySelector<HTMLAnchorElement>('a.content');
      expect(anchor).not.toBeNull();
      expect(anchor?.getAttribute('part')).toBe('content');
      expect(anchor?.getAttribute('href')).toBe('/docs/card');
      expect(anchor?.getAttribute('target')).toBe('_blank');
      expect(anchor?.getAttribute('rel')).toBe('noopener');
      expect(el.shadowRoot?.querySelector('div.content')).toBeNull();
      // Both slots live inside the anchor, so the whole surface is the link.
      expect(anchor?.querySelector('slot[name="title"]')).not.toBeNull();
      expect(anchor?.querySelector('slot:not([name])')).not.toBeNull();
    });

    it('omits target and rel when unset', async () => {
      const el = await mount(new GhCard());
      el.href = '/x';
      await el.updateComplete;
      const anchor = el.shadowRoot?.querySelector('a.content');
      expect(anchor?.hasAttribute('target')).toBe(false);
      expect(anchor?.hasAttribute('rel')).toBe(false);
    });

    it('is keyboard-focusable', async () => {
      const el = await mount(new GhCard());
      el.href = '/x';
      await el.updateComplete;
      const anchor = el.shadowRoot?.querySelector<HTMLAnchorElement>('a.content');
      expect(anchor?.tabIndex).toBe(0);
      anchor?.focus();
      expect(el.shadowRoot?.activeElement).toBe(anchor);
    });

    it('forwards focus() and click() to the anchor', async () => {
      const el = await mount(new GhCard());
      el.href = '#card-target';
      await el.updateComplete;
      const anchor = el.shadowRoot?.querySelector<HTMLAnchorElement>('a.content');
      el.focus();
      expect(el.shadowRoot?.activeElement).toBe(anchor);
      let clicked: EventTarget | null = null;
      anchor?.addEventListener('click', (event) => {
        clicked = event.target;
        event.preventDefault();
      });
      el.click();
      expect(clicked).toBe(anchor);
    });

    it('draws the sketch stroke inside the anchor, under the body', async () => {
      const el = await mount(new GhCard());
      el.href = '/x';
      await el.updateComplete;
      await setSize(el, 240, 160);
      const anchor = el.shadowRoot?.querySelector('a.content');
      expect(anchor?.querySelectorAll('svg.sketch path.sketch-stroke').length).toBeGreaterThan(0);
      const sketch = anchor?.querySelector(':scope > svg.sketch');
      expect(sketch?.getAttribute('aria-hidden')).toBe('true');
      expect(cssText()).toMatch(/\.sketch\s*{[^}]*pointer-events: none/);
    });

    it('keeps fasteners and the lined margin inside the anchor', async () => {
      const el = await mount(new GhCard());
      el.href = '/x';
      el.variant = 'lined';
      el.fastener = 'pin';
      await el.updateComplete;
      const anchor = el.shadowRoot?.querySelector('a.content');
      expect(anchor?.querySelector('svg.fastener-pin')).not.toBeNull();
      expect(anchor?.querySelector('.margin-line')).not.toBeNull();
    });

    it('labels the anchor instead of the host', async () => {
      const el = await mount(new GhCard());
      el.href = '/x';
      el.label = 'Card docs';
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('a.content')?.getAttribute('aria-label')).toBe(
        'Card docs',
      );
    });

    it('switches back to a div when href is removed', async () => {
      const el = await mount(new GhCard());
      el.href = '/x';
      await el.updateComplete;
      el.href = undefined;
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      expect(el.shadowRoot?.querySelector('div.content')).not.toBeNull();
    });

    it('rounds the plain surface with the card radius token', () => {
      expect(cssText()).toMatch(/\.content\s*{[^}]*border-radius:\s*var\(--comp-card-radius\)/);
    });

    it('declares hover stroke, focus ring and lift rules from card tokens', () => {
      const css = cssText();
      expect(css).toMatch(/a\.content:hover > \.sketch\s*{[^}]*var\(--comp-card-stroke-hover\)/);
      expect(css).toMatch(/a\.content:focus-visible[^{]*{[^}]*var\(--comp-card-focus-ring\)/);
      expect(css).toMatch(/\.content > \.sketch\s*{[^}]*var\(--comp-card-stroke-default\)/);
      expect(css).toMatch(/a\.content:hover\s*{[^}]*translateY/);
      expect(css).toMatch(
        /:host\(\[variant='sticky'\]\) a\.content:hover[^{]*{[^}]*--comp-card-hover-shadow/,
      );
      expect(css).toMatch(/a\.content:focus-visible\s*{[^}]*translateY/);
      // Focus-within lift is scoped to the div surface: a mouse-focused link card stays flat.
      expect(css).not.toMatch(/:host\(\[interactive\]\) \.content:focus-within/);
      expect(css).not.toMatch(/:focus-within\) \.content/);
    });
  });

  describe('light-DOM link (slotted <a href>, GHD-71)', () => {
    const withAnchor = (): GhCard => {
      const el = new GhCard();
      el.innerHTML = '<a href="/docs/tokens/"><h3>Tokens</h3><p>Body</p></a>';
      return el;
    };

    it('keeps a div surface and slots the consumer anchor, with no shadow anchor', async () => {
      const el = await mount(withAnchor());
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      expect(surfaceState(el).link).toBe(true);
      expect(el.querySelector('a')?.getAttribute('href')).toBe('/docs/tokens/');
    });

    it('never nests a shadow anchor around the slotted one, even when href is set', async () => {
      const el = withAnchor();
      el.href = '/elsewhere/';
      await mount(el);
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
    });

    it('does not treat a card with other content as a link card', async () => {
      const el = new GhCard();
      el.innerHTML = '<p>Text with <a href="/x">an inline link</a></p>';
      await mount(el);
      expect(surfaceState(el).link).toBe(false);
    });

    it('does not become a link card when a title slot sits next to the anchor', async () => {
      const el = new GhCard();
      el.innerHTML = '<span slot="title">Title</span><a href="/x">Body</a>';
      await mount(el);
      // The title is outside the anchor, so it must keep the surface padding.
      expect(surfaceState(el).link).toBe(false);
    });

    it('forwards focus() and click() to the slotted anchor', async () => {
      const el = await mount(withAnchor());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      el.focus();
      expect(document.activeElement).toBe(anchor);
      let clicked: EventTarget | null = null;
      anchor.addEventListener('click', (event) => {
        clicked = event.target;
        event.preventDefault();
      });
      el.click();
      expect(clicked).toBe(anchor);
    });

    it('moves the surface padding onto the anchor so the whole card is clickable', () => {
      const css = cssTextOf(GhCard.styles);
      expect(css).toMatch(/\.content\.link\s*{[^}]*padding: 0/);
      expect(css).toMatch(/::slotted\(a\)\s*{[^}]*display: block/);
      expect(css).toMatch(/\.content\.link\.focus-visible[^{]*{[^}]*var\(--comp-card-focus-ring\)/);
    });

    // Like React `Card asChild` and the `href` card: a link card is interactive
    // by nature, so it lifts and changes stroke on hover without `interactive`,
    // and lifts on keyboard focus (focus-visible) but not on mouse focus.
    it('lifts and changes stroke on hover and keyboard focus without `interactive`', () => {
      const css = cssTextOf(GhCard.styles);
      expect(css).toMatch(
        /:host\(:hover\) \.content\.link > \.sketch[^{]*{[^}]*--comp-card-stroke-hover/,
      );
      expect(css).toMatch(/:host\(:hover\) \.content\.link[^{]*{[^}]*translateY/);
      expect(css).toMatch(
        /:host\(\[variant='sticky'\]:hover\) \.content\.link[^{]*{[^}]*--comp-card-hover-shadow/,
      );
      expect(css).toMatch(/\.content\.link\.focus-visible[^{]*{[^}]*translateY/);
      expect(css).toMatch(
        /:host\(\[variant='lined'\]\) \.content\.link\.focus-visible[^{]*{[^}]*--comp-card-hover-shadow/,
      );
      expect(css).toMatch(
        /\.content\.link,\s*\.content\.stretched,\s*a\.content\s*{[^}]*transition:/,
      );
      // Mouse focus must not lift it, even with `interactive` (React lifts asChild on focusVisible only).
      expect(css).toContain(
        ':host([interactive]) div.content:not(.link):not(.stretched):focus-within',
      );
      expect(css).toContain(
        ':host([interactive]:focus-within) div.content:not(.link):not(.stretched)',
      );
      expect(css).not.toMatch(/:host\(\[interactive\]\) div\.content:focus-within/);
    });

    it('shows the focus ring on the paper while the anchor has keyboard focus', async () => {
      const el = await mount(withAnchor());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      anchor.focus();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(true);
      anchor.blur();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(false);
    });

    it('shows the ring when keyboard input follows a mouse focus, without a new focusin', async () => {
      const el = await mount(withAnchor());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      // Mouse focus: the browser does not match :focus-visible.
      let focusVisible = false;
      const matches = anchor.matches.bind(anchor);
      Object.defineProperty(anchor, 'matches', {
        value: (selector: string): boolean =>
          selector === ':focus-visible' ? focusVisible : matches(selector),
      });
      anchor.focus();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(false);
      // A key press switches the modality to keyboard while focus stays put.
      focusVisible = true;
      anchor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(true);
    });

    it('forwards label to the slotted anchor and removes it when cleared', async () => {
      const el = withAnchor();
      el.label = 'Read token documentation';
      await mount(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      expect(anchor.getAttribute('aria-label')).toBe('Read token documentation');
      el.label = 'Tokens';
      await el.updateComplete;
      expect(anchor.getAttribute('aria-label')).toBe('Tokens');
      el.label = '';
      await el.updateComplete;
      expect(anchor.hasAttribute('aria-label')).toBe(false);
    });

    it("keeps the consumer's own aria-label on the slotted anchor", async () => {
      const el = new GhCard();
      el.innerHTML = '<a href="/x/" aria-label="Own name">Body</a>';
      el.label = 'Card label';
      await mount(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      expect(anchor.getAttribute('aria-label')).toBe('Own name');
      el.label = '';
      await el.updateComplete;
      expect(anchor.getAttribute('aria-label')).toBe('Own name');
    });

    it('leaves a label the author set back to the forwarded text', async () => {
      const el = withAnchor();
      el.label = 'Card label';
      await mount(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      anchor.setAttribute('aria-label', 'Mine');
      el.requestUpdate();
      await el.updateComplete;
      anchor.setAttribute('aria-label', 'Card label');
      el.requestUpdate();
      await el.updateComplete;
      el.label = 'Other';
      await el.updateComplete;
      expect(anchor.getAttribute('aria-label')).toBe('Card label');
      el.label = '';
      await el.updateComplete;
      expect(anchor.getAttribute('aria-label')).toBe('Card label');
    });

    it('removes the forwarded label when the anchor stops being the link', async () => {
      const el = withAnchor();
      el.label = 'Card label';
      await mount(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      el.append(document.createElement('p'));
      await settle(el);
      expect(anchor.hasAttribute('aria-label')).toBe(false);
    });

    it('leaves link mode when a title heading is added, and re-enters it when removed', async () => {
      const el = await mount(withAnchor());
      expect(surfaceState(el).link).toBe(true);
      const title = document.createElement('h3');
      title.slot = 'title';
      title.textContent = 'Title';
      el.prepend(title);
      await settle(el);
      expect(surfaceState(el).link).toBe(false);
      title.remove();
      await settle(el);
      expect(surfaceState(el).link).toBe(true);
    });

    it('follows the slotted anchor gaining or losing href after render', async () => {
      const el = new GhCard();
      el.innerHTML = '<a>Body</a>';
      await mount(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      expect(surfaceState(el).link).toBe(false);
      anchor.setAttribute('href', '/x/');
      await settle(el);
      expect(surfaceState(el).link).toBe(true);
      anchor.removeAttribute('href');
      await settle(el);
      expect(surfaceState(el).link).toBe(false);
    });

    it('never renders a shadow anchor around a light-DOM link next to a sibling, even with href', async () => {
      const el = new GhCard();
      el.innerHTML = '<a href="/inner/">Body</a><p>More</p>';
      el.href = '/outer/';
      await mount(el);
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      // Not the sole child, so the anchor does not fill the card either.
      expect(surfaceState(el).link).toBe(false);
    });

    it('moves the focus ring onto the paper when link mode starts while the anchor is focused', async () => {
      const el = new GhCard();
      el.innerHTML = '<h3 slot="title">Title</h3><a href="/x/">Body</a>';
      await mount(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      anchor.focus();
      await el.updateComplete;
      expect(surfaceState(el).link).toBe(false);
      // Link mode suppresses the anchor's own outline, so the paper must take the ring.
      el.querySelector('h3')?.remove();
      await settle(el);
      expect(document.activeElement).toBe(anchor);
      expect(surfaceState(el).link).toBe(true);
      expect(surfaceState(el).ring).toBe(true);
    });

    it('reconciles link mode after reconnecting when the anchor changed while detached', async () => {
      const el = new GhCard();
      el.innerHTML = '<a>Body</a>';
      await mount(el);
      el.remove();
      el.querySelector('a')?.setAttribute('href', '/x/');
      document.body.append(el);
      await settle(el);
      expect(surfaceState(el).link).toBe(true);
    });
  });

  describe('stretched title link (GHD-83)', () => {
    /** A card that stretches its title link (`title-link`). */
    const titled = (): GhCard => {
      const el = new GhCard();
      el.titleLink = true;
      return el;
    };
    const withTitleLink = (): GhCard => {
      const el = titled();
      el.innerHTML = '<h3 slot="title"><a href="/docs/tokens/">Tokens</a></h3><p>Body</p>';
      return el;
    };
    const lightStyles = (root: ParentNode = document): HTMLStyleElement[] => [
      ...root.querySelectorAll<HTMLStyleElement>('style[data-ghds-light-styles="gh-card"]'),
    ];

    afterEach(() => {
      for (const style of lightStyles()) style.remove();
    });

    // A link in the title of an existing card, next to controls in its body,
    // must not start covering them: the stretch is opt-in, as CardLink is.
    it('leaves a title link alone without title-link', async () => {
      const el = new GhCard();
      el.innerHTML =
        '<h3 slot="title"><a href="/docs/tokens/">Tokens</a></h3><p>Body <button>Act</button></p>';
      await mount(el);
      expect(surfaceState(el).stretched).toBe(false);
      expect(el.querySelector('a')?.hasAttribute('data-ghds-card-link')).toBe(false);
      expect(lightStyles()).toHaveLength(0);
      el.titleLink = true;
      await el.updateComplete;
      expect(surfaceState(el).stretched).toBe(true);
      el.titleLink = false;
      await el.updateComplete;
      expect(surfaceState(el).stretched).toBe(false);
      expect(el.querySelector('a')?.hasAttribute('data-ghds-card-link')).toBe(false);
    });

    it('keeps the label another card with the same label forwarded', async () => {
      const first = withTitleLink();
      first.label = 'Tokens docs';
      await mount(first);
      const anchor = first.querySelector('a') as HTMLAnchorElement;
      first.remove();
      const second = titled();
      second.label = 'Tokens docs';
      second.innerHTML = '<h3 slot="title"></h3><p>Body</p>';
      await mount(second);
      second.querySelector('h3')?.append(anchor);
      await settle(second);
      expect(anchor.getAttribute('aria-label')).toBe('Tokens docs');
      document.body.append(first);
      await settle(first);
      expect(anchor.getAttribute('aria-label')).toBe('Tokens docs');
    });

    // A same-origin iframe has its own Element class.
    it('follows a title made in another window', async () => {
      const frame = document.createElement('iframe');
      document.body.append(frame);
      const inner = frame.contentDocument as Document;
      const el = titled();
      inner.body.append(el);
      const heading = inner.createElement('h3');
      heading.slot = 'title';
      heading.innerHTML = '<a href="/docs/tokens/">Tokens</a>';
      el.append(heading);
      await settle(el);
      expect(surfaceState(el).stretched).toBe(true);
      heading.querySelector('a')?.removeAttribute('href');
      await settle(el);
      expect(surfaceState(el).stretched).toBe(false);
    });

    it('renders no shadow anchor around two title links of a title-link card', async () => {
      const el = titled();
      el.href = '/fallback';
      el.innerHTML = '<h3 slot="title"><a href="/a">A</a> <a href="/b">B</a></h3><p>Body</p>';
      await mount(el);
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      expect(surfaceState(el).stretched).toBe(false);
    });

    it("leaves a nested card's title link to that card", async () => {
      const outer = new GhCard();
      outer.innerHTML =
        '<div slot="title"><gh-card title-link><h3 slot="title"><a href="/inner">Inner</a></h3></gh-card></div>';
      await mount(outer);
      const inner = outer.querySelector('gh-card') as GhCard;
      await settle(inner);
      const anchor = inner.querySelector('a') as HTMLAnchorElement;
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(true);
      outer.titleLink = true;
      await settle(outer);
      expect(surfaceState(outer).stretched).toBe(false);
      outer.titleLink = false;
      await settle(outer);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(true);
    });

    it('shows the ring for a title link made in another window', async () => {
      const frame = document.createElement('iframe');
      document.body.append(frame);
      const inner = frame.contentDocument as Document;
      const el = titled();
      el.innerHTML = '<p>Body</p>';
      document.body.append(el);
      await settle(el);
      const heading = inner.createElement('h3');
      heading.slot = 'title';
      heading.innerHTML = '<a href="/docs/tokens/">Tokens</a>';
      el.prepend(heading);
      await settle(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      anchor.focus();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(true);
    });

    it('drops the ring when the link stops its focusout', async () => {
      const el = await mount(withTitleLink());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      anchor.addEventListener('focusout', (event) => event.stopPropagation());
      const after = document.createElement('button');
      document.body.append(after);
      anchor.focus();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(true);
      after.focus();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(false);
      after.remove();
    });

    it('releases its forwarded label when it disconnects, and restores it on return', async () => {
      const el = withTitleLink();
      el.label = 'Card label';
      await mount(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      expect(anchor.getAttribute('aria-label')).toBe('Card label');
      el.remove();
      expect(anchor.hasAttribute('aria-label')).toBe(false);
      document.body.append(el);
      await settle(el);
      expect(anchor.getAttribute('aria-label')).toBe('Card label');
    });

    it('releases its title link mark when it disconnects, and marks it again on return', async () => {
      const el = await mount(withTitleLink());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      el.remove();
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(false);
      document.body.append(el);
      await settle(el);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(true);
    });

    it("keeps an author's label that repeats the text once forwarded", async () => {
      const first = withTitleLink();
      first.label = 'Tokens docs';
      await mount(first);
      const anchor = first.querySelector('a') as HTMLAnchorElement;
      // The author takes the label over, then sets the same text again.
      anchor.setAttribute('aria-label', 'Mine');
      first.requestUpdate();
      await settle(first);
      anchor.setAttribute('aria-label', 'Tokens docs');
      first.remove();
      const second = titled();
      second.label = 'Other';
      second.innerHTML = '<h3 slot="title"></h3><p>Body</p>';
      await mount(second);
      second.querySelector('h3')?.append(anchor);
      await settle(second);
      expect(anchor.getAttribute('aria-label')).toBe('Tokens docs');
    });

    it("keeps an author's label changed just before the card disconnects", async () => {
      const first = withTitleLink();
      first.label = 'Tokens docs';
      await mount(first);
      const anchor = first.querySelector('a') as HTMLAnchorElement;
      // The author takes the label over, and the card leaves before it updates.
      anchor.setAttribute('aria-label', 'Mine');
      first.remove();
      anchor.setAttribute('aria-label', 'Tokens docs');
      const second = titled();
      second.label = 'Other';
      second.innerHTML = '<h3 slot="title"></h3><p>Body</p>';
      await mount(second);
      second.querySelector('h3')?.append(anchor);
      await settle(second);
      expect(anchor.getAttribute('aria-label')).toBe('Tokens docs');
    });

    it("keeps an author's label changed just before the link moves out", async () => {
      const first = withTitleLink();
      first.label = 'Tokens docs';
      await mount(first);
      const anchor = first.querySelector('a') as HTMLAnchorElement;
      // The author takes the label over, and the link leaves before the card updates.
      anchor.setAttribute('aria-label', 'Mine');
      const parking = document.createElement('div');
      document.body.append(parking);
      parking.append(anchor);
      await settle(first);
      anchor.setAttribute('aria-label', 'Tokens docs');
      const second = titled();
      second.label = 'Other';
      second.innerHTML = '<h3 slot="title"></h3><p>Body</p>';
      await mount(second);
      second.querySelector('h3')?.append(anchor);
      await settle(second);
      expect(anchor.getAttribute('aria-label')).toBe('Tokens docs');
      parking.remove();
    });

    // Each card's MutationObserver fires in the order the cards were built, so
    // building the new card first makes it update before the old one.
    describe.each([
      ['the old card', false],
      ['the new card', true],
    ])('when a link moves between connected cards and %s updates first', (_, newCardFirst) => {
      const move = async (newLabel: string): Promise<[GhCard, GhCard, HTMLAnchorElement]> => {
        const make = (): GhCard => {
          const card = titled();
          card.label = newLabel;
          card.innerHTML = '<h3 slot="title"></h3><p>Body</p>';
          return card;
        };
        const early = newCardFirst ? make() : null;
        const first = withTitleLink();
        first.label = 'Old card';
        const second = early ?? make();
        await mount(first);
        await mount(second);
        const anchor = first.querySelector('a') as HTMLAnchorElement;
        second.querySelector('h3')?.append(anchor);
        await settle(first);
        await settle(second);
        return [first, second, anchor];
      };

      it("gives the link the new card's label, which the old card then leaves alone", async () => {
        const [first, second, anchor] = await move('New card');
        expect(anchor.getAttribute('aria-label')).toBe('New card');
        first.label = 'Changed';
        await first.updateComplete;
        first.remove();
        expect(anchor.getAttribute('aria-label')).toBe('New card');
        second.label = '';
        await second.updateComplete;
        expect(anchor.hasAttribute('aria-label')).toBe(false);
      });

      it('drops the old label when the new card has none', async () => {
        const [, , anchor] = await move('');
        expect(anchor.hasAttribute('aria-label')).toBe(false);
      });

      it('keeps the link stretched over the new card', async () => {
        const [, second, anchor] = await move('New card');
        expect(anchor.hasAttribute('data-ghds-card-link')).toBe(true);
        expect(surfaceState(second).stretched).toBe(true);
      });
    });

    it('leaves the link to the card it moved into while the old card was detached', async () => {
      const first = withTitleLink();
      first.label = 'Old card';
      await mount(first);
      const anchor = first.querySelector('a') as HTMLAnchorElement;
      first.remove();
      const second = titled();
      second.label = 'New card';
      second.innerHTML = '<h3 slot="title"></h3><p>Body</p>';
      await mount(second);
      second.querySelector('h3')?.append(anchor);
      await settle(second);
      document.body.append(first);
      await settle(first);
      first.label = 'Changed';
      await first.updateComplete;
      expect(anchor.getAttribute('aria-label')).toBe('New card');
      second.remove();
      expect(anchor.hasAttribute('aria-label')).toBe(false);
    });

    it('leaves the link unlabelled and unmarked when an update lands after it disconnects', async () => {
      const el = withTitleLink();
      el.label = 'Card label';
      await mount(el);
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      el.tone = 'info';
      el.remove();
      await el.updateComplete;
      expect(anchor.hasAttribute('aria-label')).toBe(false);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(false);
    });

    it('reflects title-link', async () => {
      const el = await mount(withTitleLink());
      expect(el.hasAttribute('title-link')).toBe(true);
    });

    it('marks the anchor in the title as the card link, with no shadow anchor', async () => {
      const el = withTitleLink();
      el.href = '/elsewhere/';
      await mount(el);
      expect(el.shadowRoot?.querySelector('a')).toBeNull();
      expect(el.querySelector('a')?.hasAttribute('data-ghds-card-link')).toBe(true);
      expect(surfaceState(el).stretched).toBe(true);
      expect(surfaceState(el).link).toBe(false);
    });

    it('adds its light-DOM styles to the document once for every card', async () => {
      await mount(withTitleLink());
      await mount(withTitleLink());
      const styles = lightStyles();
      expect(styles).toHaveLength(1);
      const css = styles[0]?.textContent ?? '';
      // The link takes the title colour, not the browser's link colour.
      expect(css).toMatch(
        /gh-card > \[slot='title'\] a\[data-ghds-card-link\]\s*{[^}]*color: inherit !important/,
      );
      expect(css).toMatch(
        /gh-card > \[slot='title'\] a\[data-ghds-card-link\]\s*{[^}]*text-decoration: none !important/,
      );
      // The overlay covers the whole paper, padding included.
      expect(css).toMatch(/a\[data-ghds-card-link\]::after\s*{[^}]*content: ''/);
      expect(css).toMatch(/a\[data-ghds-card-link\]::after\s*{[^}]*position: absolute/);
      // The ring is drawn on the paper, as for a wrapping link.
      expect(css).toMatch(
        /a\[data-ghds-card-link\]\[data-ghds-card-link-ring\]:focus-visible\s*{[^}]*outline: none/,
      );
    });

    it('adds them to the shadow root a card is rendered in', async () => {
      const outer = document.createElement('div');
      document.body.append(outer);
      const shadow = outer.attachShadow({ mode: 'open' });
      const el = withTitleLink();
      shadow.append(el);
      await el.updateComplete;
      expect(lightStyles(shadow)).toHaveLength(1);
    });

    it('adds no styles for a card without a title link', async () => {
      const el = titled();
      el.innerHTML = '<h3 slot="title">Tokens</h3><p>Body with <a href="/x">a link</a></p>';
      await mount(el);
      expect(lightStyles()).toHaveLength(0);
      expect(el.querySelector('a')?.hasAttribute('data-ghds-card-link')).toBe(false);
    });

    it('forwards focus() and click() to the title link', async () => {
      const el = await mount(withTitleLink());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      el.focus();
      expect(document.activeElement).toBe(anchor);
      let clicked: EventTarget | null = null;
      anchor.addEventListener('click', (event) => {
        clicked = event.target;
        event.preventDefault();
      });
      el.click();
      expect(clicked).toBe(anchor);
    });

    it('shows the focus ring on the paper while the link has keyboard focus', async () => {
      const el = await mount(withTitleLink());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      let focusVisible = false;
      const matches = anchor.matches.bind(anchor);
      Object.defineProperty(anchor, 'matches', {
        value: (selector: string): boolean =>
          selector === ':focus-visible' ? focusVisible : matches(selector),
      });
      anchor.focus();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(false);
      focusVisible = true;
      anchor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(true);
      anchor.blur();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(false);
    });

    it('forwards label to the title link', async () => {
      const el = withTitleLink();
      el.label = 'Read the token documentation';
      await mount(el);
      expect(el.querySelector('a')?.getAttribute('aria-label')).toBe(
        'Read the token documentation',
      );
    });

    it('lets the link go when it loses href or its heading is removed', async () => {
      const el = await mount(withTitleLink());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      anchor.removeAttribute('href');
      await settle(el);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(false);
      expect(surfaceState(el).stretched).toBe(false);

      anchor.setAttribute('href', '/docs/tokens/');
      await settle(el);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(true);

      el.querySelector('h3')?.remove();
      await settle(el);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(false);
      expect(surfaceState(el).stretched).toBe(false);
    });

    it('picks up a link added to the title heading after render', async () => {
      const el = titled();
      el.innerHTML = '<h3 slot="title">Tokens</h3><p>Body</p>';
      await mount(el);
      const heading = el.querySelector('h3') as HTMLHeadingElement;
      heading.innerHTML = '<a href="/docs/tokens/">Tokens</a>';
      await settle(el);
      expect(surfaceState(el).stretched).toBe(true);
    });

    // The link became the title link without a new focusin; its own outline
    // is suppressed, so the paper must show the ring at once.
    it('shows the ring when a focused link becomes the title link', async () => {
      const el = titled();
      el.innerHTML = '<h3 slot="title"><a href="/a">A</a> <a href="/b">B</a></h3><p>Body</p>';
      await mount(el);
      const second = el.querySelectorAll('a')[1] as HTMLAnchorElement;
      second.focus();
      await el.updateComplete;
      expect(surfaceState(el).stretched).toBe(false);
      el.querySelector('a')?.remove();
      await settle(el);
      expect(surfaceState(el).stretched).toBe(true);
      expect(surfaceState(el).ring).toBe(true);
    });

    // Static HTML: a keyboard user can tab to the link before the card
    // upgrades, and no focusin reaches the card. A focused link whose heading
    // moves into the title slot is the same case.
    it('shows the ring for a link that had the focus before it became the title link', async () => {
      const el = titled();
      el.innerHTML = '<h3 slot="later"><a href="/docs/tokens/">Tokens</a></h3><p>Body</p>';
      await mount(el);
      (el.querySelector('a') as HTMLAnchorElement).focus();
      await el.updateComplete;
      el.querySelector('h3')?.setAttribute('slot', 'title');
      await settle(el);
      expect(surfaceState(el).stretched).toBe(true);
      expect(surfaceState(el).ring).toBe(true);
    });

    it('leaves the mark on a link moved into another card', async () => {
      const first = await mount(withTitleLink());
      const anchor = first.querySelector('a') as HTMLAnchorElement;
      first.remove();
      const second = titled();
      second.innerHTML = '<h3 slot="title"></h3><p>Body</p>';
      await mount(second);
      second.querySelector('h3')?.append(anchor);
      await settle(second);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(true);
      // The first card comes back without its link.
      document.body.append(first);
      await settle(first);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(true);
    });

    it('unmarks a link moved into a card whose title already has a link', async () => {
      const first = await mount(withTitleLink());
      const anchor = first.querySelector('a') as HTMLAnchorElement;
      const second = titled();
      second.innerHTML = '<h3 slot="title"><a href="/b">B</a></h3><p>Body</p>';
      await mount(second);
      second.querySelector('h3')?.append(anchor);
      await settle(second);
      await settle(first);
      expect(anchor.hasAttribute('data-ghds-card-link')).toBe(false);
      expect(second.querySelector('a')?.hasAttribute('data-ghds-card-link')).toBe(false);
    });

    // The light-DOM styles drop the link's own outline only while the paper
    // draws the ring, so a focus the card never sees keeps the outline.
    it('marks the link for the ring only while the paper draws it', async () => {
      const el = await mount(withTitleLink());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      expect(anchor.hasAttribute('data-ghds-card-link-ring')).toBe(false);
      anchor.focus();
      await el.updateComplete;
      expect(anchor.hasAttribute('data-ghds-card-link-ring')).toBe(true);
      anchor.blur();
      await el.updateComplete;
      expect(anchor.hasAttribute('data-ghds-card-link-ring')).toBe(false);
      const css = lightStyles()[0]?.textContent ?? '';
      expect(css).toMatch(
        /a\[data-ghds-card-link\]\[data-ghds-card-link-ring\]:focus-visible\s*{[^}]*outline: none/,
      );
      expect(css).not.toMatch(/a\[data-ghds-card-link\]:focus-visible/);
    });

    it('counts the links in every child of the title slot', async () => {
      const el = titled();
      el.innerHTML =
        '<span slot="title"><a href="/a">A</a></span><span slot="title"><a href="/b">B</a></span><p>Body</p>';
      await mount(el);
      expect(surfaceState(el).stretched).toBe(false);
      const sole = titled();
      sole.innerHTML =
        '<span slot="title">Kicker</span><h3 slot="title"><a href="/b">B</a></h3><p>Body</p>';
      await mount(sole);
      expect(surfaceState(sole).stretched).toBe(true);
    });

    // Firefox can remove a focused link without a focusout reaching the card.
    it('drops a stale ring when the link comes back without the focus', async () => {
      const el = await mount(withTitleLink());
      const anchor = el.querySelector('a') as HTMLAnchorElement;
      const heading = el.querySelector('h3') as HTMLHeadingElement;
      anchor.focus();
      await el.updateComplete;
      expect(surfaceState(el).ring).toBe(true);
      // Detach without a focusout, then put it back unfocused.
      const stop = (event: Event) => event.stopImmediatePropagation();
      el.addEventListener('focusout', stop, { capture: true });
      anchor.remove();
      el.removeEventListener('focusout', stop, { capture: true });
      await settle(el);
      heading.append(anchor);
      await settle(el);
      expect(surfaceState(el).ring).toBe(false);
    });

    it("drops a card's forwarded label from a link moved into another card", async () => {
      const first = withTitleLink();
      first.label = 'Old card';
      await mount(first);
      const anchor = first.querySelector('a') as HTMLAnchorElement;
      expect(anchor.getAttribute('aria-label')).toBe('Old card');
      first.remove();
      const second = titled();
      second.innerHTML = '<h3 slot="title"></h3><p>Body</p>';
      await mount(second);
      second.querySelector('h3')?.append(anchor);
      await settle(second);
      expect(anchor.hasAttribute('aria-label')).toBe(false);
      second.label = 'New card';
      await settle(second);
      expect(anchor.getAttribute('aria-label')).toBe('New card');
    });

    it('ignores a link inside an SVG in the title', async () => {
      const el = titled();
      el.innerHTML =
        '<h3 slot="title"><svg><a href="/x"><text>Icon</text></a></svg> Tokens</h3><p>Body</p>';
      await mount(el);
      expect(surfaceState(el).stretched).toBe(false);
      expect(() => el.click()).not.toThrow();
    });

    it('picks up a heading moved into the title slot', async () => {
      const el = titled();
      el.innerHTML = '<h3 slot="later"><a href="/docs/tokens/">Tokens</a></h3><p>Body</p>';
      await mount(el);
      expect(surfaceState(el).stretched).toBe(false);
      el.querySelector('h3')?.setAttribute('slot', 'title');
      await settle(el);
      expect(surfaceState(el).stretched).toBe(true);
    });

    // A live list or table in the body must not re-render the card.
    it('ignores changes deep in the body, outside the title', async () => {
      const el = titled();
      el.innerHTML = '<h3 slot="title">Tokens</h3><ul><li>One</li></ul>';
      await mount(el);
      const update = vi.spyOn(el, 'requestUpdate');
      el.querySelector('ul')?.append(document.createElement('li'));
      await settle(el);
      expect(update).not.toHaveBeenCalled();
    });

    it('lifts, changes stroke and draws the ring like a wrapping link card', () => {
      const css = cssTextOf(GhCard.styles);
      expect(css).toMatch(
        /:host\(:hover\) \.content\.stretched > \.sketch[^{]*{[^}]*--comp-card-stroke-hover/,
      );
      expect(css).toMatch(/:host\(:hover\) \.content\.stretched[^{]*{[^}]*translateY/);
      expect(css).toMatch(
        /:host\(\[variant='sticky'\]:hover\) \.content\.stretched[^{]*{[^}]*--comp-card-hover-shadow/,
      );
      expect(css).toMatch(/\.content\.stretched\.focus-visible[^{]*{[^}]*translateY/);
      expect(css).toMatch(
        /\.content\.stretched\.focus-visible[^{]*{[^}]*outline: var\(--sys-border-width-thick\) solid var\(--comp-card-focus-ring\)/,
      );
      expect(css).toMatch(/\.content\.stretched,[^{]*{[^}]*transition:/);
      expect(css).toContain('div.content:not(.link):not(.stretched):focus-within');
    });

    // The overlay covers the paper itself (.content, its containing block),
    // whatever the paper's padding, height or the title's direction; .body
    // stays unpositioned and the decorations go below the content instead.
    it('sizes the overlay from the paper, keeping the content above the decorations', async () => {
      const css = cssTextOf(GhCard.styles);
      expect(css).toMatch(/\.content\.stretched > \.body\s*{[^}]*position: static/);
      expect(css).toMatch(/\.content\.stretched\s*{[^}]*isolation: isolate/);
      expect(css).toMatch(/\.content\.stretched > :not\(\.body\)\s*{[^}]*z-index: -1/);
      await mount(withTitleLink());
      const light = lightStyles()[0]?.textContent ?? '';
      expect(light).toMatch(/a\[data-ghds-card-link\]::after\s*{[^}]*inset: 0/);
      expect(light).not.toContain('--_pad');
    });
  });

  describe('paper variants', () => {
    const cssText = (): string => cssTextOf(GhCard.styles);

    it('defaults to plain/neutral/none/none and reflects attributes', async () => {
      const el = await mount(new GhCard());
      expect(el.variant).toBe('plain');
      expect(el.tone).toBe('neutral');
      expect(el.fastener).toBe('none');
      expect(el.tilt).toBe('none');
      expect(el.interactive).toBe(false);
      el.variant = 'lined';
      el.tone = 'warning';
      el.fastener = 'pin';
      el.tilt = 'left';
      el.interactive = true;
      await el.updateComplete;
      expect(el.getAttribute('variant')).toBe('lined');
      expect(el.getAttribute('tone')).toBe('warning');
      expect(el.getAttribute('fastener')).toBe('pin');
      expect(el.getAttribute('tilt')).toBe('left');
      expect(el.hasAttribute('interactive')).toBe(true);
    });

    it.each(['sticky', 'lined'] as const)('%s renders no sketch outline', async (variant) => {
      const el = await mount(new GhCard());
      el.variant = variant;
      await el.updateComplete;
      await setSize(el, 240, 160);
      expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length).toBe(0);
    });

    it('renders an unknown variant as plain', async () => {
      const el = await mount(new GhCard());
      el.setAttribute('variant', 'foo');
      await el.updateComplete;
      await setSize(el, 240, 160);
      expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length).toBeGreaterThan(0);
    });

    it('elevated on a paper variant draws no sketch shadow', async () => {
      const el = await mount(new GhCard());
      el.variant = 'sticky';
      el.elevated = true;
      await el.updateComplete;
      await setSize(el, 240, 160);
      expect(el.shadowRoot?.querySelectorAll('path.sketch-shadow').length).toBe(0);
    });

    it('styles sticky tone backgrounds from tokens', () => {
      expect(cssText()).toContain(":host([variant='sticky'][tone='warning']) .content");
      expect(cssText()).toContain('var(--comp-card-sticky-bg-warning)');
      expect(cssText()).toContain('var(--comp-card-lined-bg)');
    });

    it('renders an aria-hidden tape mark', async () => {
      const el = await mount(new GhCard());
      el.fastener = 'tape';
      await el.updateComplete;
      const tape = el.shadowRoot?.querySelector('.fastener-tape');
      expect(tape?.getAttribute('aria-hidden')).toBe('true');
    });

    it('renders an aria-hidden pin svg', async () => {
      const el = await mount(new GhCard());
      el.fastener = 'pin';
      await el.updateComplete;
      const pin = el.shadowRoot?.querySelector('svg.fastener-pin');
      expect(pin?.getAttribute('aria-hidden')).toBe('true');
      expect(pin?.getAttribute('focusable')).toBe('false');
      expect(pin?.getAttribute('viewBox')).toBe('0 0 28 30');
    });

    it('draws the pin highlight with its own opacity token', () => {
      expect(cssText()).toMatch(
        /\.pin-highlight\s*{[^}]*fill-opacity: var\(--comp-card-fastener-pin-highlightOpacity\)/,
      );
    });

    it('paints the fastener after the sketch so the outline never covers it', async () => {
      const el = await mount(new GhCard());
      el.fastener = 'pin';
      await el.updateComplete;
      const sketch = el.shadowRoot?.querySelector('svg.sketch');
      const pin = el.shadowRoot?.querySelector('svg.fastener-pin');
      expect(sketch).not.toBeNull();
      expect(sketch?.compareDocumentPosition(pin as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('renders no fastener by default', async () => {
      const el = await mount(new GhCard());
      expect(el.shadowRoot?.querySelector('.fastener-tape, .fastener-pin')).toBeNull();
    });

    it('draws the lined margin line as an aria-hidden element on the inline-start edge', async () => {
      const el = await mount(new GhCard());
      expect(el.shadowRoot?.querySelector('.margin-line')).toBeNull();
      el.variant = 'lined';
      await el.updateComplete;
      const line = el.shadowRoot?.querySelector('.content > .margin-line');
      expect(line?.getAttribute('aria-hidden')).toBe('true');
      // Positioned siblings paint in DOM order, so `.body` must come after the line.
      expect(line?.nextElementSibling?.classList.contains('body')).toBe(true);
      expect(cssText()).toMatch(
        /\.margin-line\s*{[^}]*inset-inline-start: var\(--comp-card-lined-margin-offset\)/,
      );
      // The margin line is its own element, not a 90deg gradient in the background.
      expect(cssText()).not.toMatch(/linear-gradient\(\s*90deg/);
      el.variant = 'sticky';
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('.margin-line')).toBeNull();
    });

    it('lifts when the host itself is focused', async () => {
      const css = cssText();
      expect(css).toContain(
        ':host([interactive]:focus-within) div.content:not(.link):not(.stretched)',
      );
      expect(css).toMatch(
        /:host\(\[interactive\]\[variant='sticky'\]:focus-within\) div\.content:not\(\.link\):not\(\.stretched\),\s*:host\(\[interactive\]\[variant='lined'\]:focus-within\) div\.content:not\(\.link\):not\(\.stretched\)\s*{[^}]*box-shadow: var\(--comp-card-hover-shadow\)/,
      );
      const el = await mount(new GhCard());
      el.interactive = true;
      el.tabIndex = 0;
      await el.updateComplete;
      el.focus();
      expect(document.activeElement).toBe(el);
      expect(el.matches(':focus-within')).toBe(true);
      // The rule above is what lifts it: the inner `.content` does not match on host focus.
      expect(el.shadowRoot?.querySelector('.content')?.matches(':focus-within')).toBe(false);
    });

    // jsdom has no :focus-visible styling, so this checks the stylesheet text;
    // the rendered ring is asserted in the InteractiveFocused story.
    it('declares the focus-visible host rules that move the ring onto the paper', () => {
      const css = cssText();
      // The default outline is suppressed only on :focus-visible, where the ring replaces it.
      expect(css).toMatch(/:host\(:focus-visible\)\s*{\s*outline: none;?\s*}/);
      expect(css).toMatch(
        /:host\(:focus-visible\) \.content\s*{[^}]*outline: var\(--sys-border-width-thick\) solid var\(--comp-card-focus-ring\)/,
      );
      expect(css).toMatch(
        /:host\(:focus-visible\) \.content\s*{[^}]*outline-offset: var\(--sys-spacing-xs\)/,
      );
      // Same ring as link mode: one rule serves both selectors.
      expect(css).toMatch(/a\.content:focus-visible,\s*:host\(:focus-visible\) \.content\s*{/);
    });

    it('declares interactive lift rules', () => {
      const css = cssText();
      expect(css).toContain('@media (hover: hover)');
      expect(css).toContain(':host([interactive]) .content:hover');
      expect(css).toContain(
        ':host([interactive]) div.content:not(.link):not(.stretched):focus-within',
      );
      expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*{[^}]*transition: none/);
    });
  });
});
