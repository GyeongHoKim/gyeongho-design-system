import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * The consumer's light-DOM link for a component that supports one (GHD-71).
 *
 * Returns the host's only element child when it is an `<a href>`, otherwise
 * `null`. Every element child counts, including ones assigned to a named slot
 * (e.g. a `gh-card` `slot="title"` heading): content outside the anchor would
 * otherwise lose the surface padding and fall outside the clickable area.
 * Because the anchor is authored in light DOM, it is in the static HTML before
 * any JavaScript runs: crawlers and no-JS visitors get a real link, and the
 * component only styles it once it upgrades.
 */
export function slottedLink(host: HTMLElement): HTMLAnchorElement | null {
  if (host.children.length !== 1) {
    return null;
  }
  const only = host.firstElementChild;
  return only instanceof HTMLAnchorElement && only.hasAttribute('href') ? only : null;
}

/**
 * The host's first element child that is an `<a href>`, or `null`.
 *
 * Wider than {@link slottedLink}: a light-DOM link next to other content does
 * not fill the component, but the component must still never render its own
 * shadow `<a>` (or `<button>`) around it, or the two controls would nest.
 */
export function childLink(host: HTMLElement): HTMLAnchorElement | null {
  for (const child of host.children) {
    if (child instanceof HTMLAnchorElement && child.hasAttribute('href')) return child;
  }
  return null;
}

/**
 * The link in the host's title: the only `<a href>` inside the children
 * assigned to the title slot, or `null` (GHD-83).
 *
 * A title that holds the card's link keeps the title styling and names the
 * link with the title text alone, where a wrapping {@link slottedLink} is
 * named by the whole card. A title with more than one link has no single link
 * to stretch over the card.
 */
export function titleLink(host: HTMLElement): HTMLAnchorElement | null {
  const links = titleLinks(host);
  return links.length === 1 ? (links[0] ?? null) : null;
}

/**
 * Every link in the host's title: the `<a href>` inside the children assigned
 * to the title slot, leaving out those of a card nested in the title, which
 * are that card's.
 */
export function titleLinks(host: HTMLElement): HTMLAnchorElement[] {
  const links: HTMLAnchorElement[] = [];
  for (const child of host.children) {
    if (child.getAttribute('slot') !== 'title') continue;
    for (const link of child.querySelectorAll('a[href]')) {
      if (isHtmlLink(link) && link.parentElement?.closest(host.localName) === host) {
        links.push(link);
      }
    }
  }
  return links;
}

/**
 * Whether `node` is an HTML `<a>`, by namespace and name rather than
 * `instanceof`, which fails for one made in a same-origin iframe. An `<a>` in
 * an inline SVG is an SVGAElement, with no `click()` and no box for the overlay.
 */
export function isHtmlLink(node: unknown): node is HTMLAnchorElement {
  return (
    typeof node === 'object' &&
    node !== null &&
    (node as Node).nodeType === ELEMENT_NODE &&
    (node as Element).namespaceURI === HTML_NAMESPACE &&
    (node as Element).localName === 'a'
  );
}

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const ELEMENT_NODE = 1;

/** Options for {@link SlottedLinkController}. */
export interface SlottedLinkControllerOptions {
  /**
   * Also re-render on a change anywhere inside a child matching this
   * selector, for a link nested in it, such as a {@link titleLink} in
   * `[slot="title"]`. Changes deep in other children (a live list in the
   * body) never re-render the host.
   */
  deepIn?: string;
}

/**
 * Re-renders its host whenever the result of {@link slottedLink} may change.
 *
 * `slotchange` alone misses two cases: a child anchor gaining or losing `href`
 * (an attribute change never reassigns a slot), and a child added to or removed
 * from a different slot than the one listening (e.g. a `gh-card` title heading).
 * A MutationObserver on the host's children covers both. The observer is off
 * while the host is detached, so reconnecting re-renders once to pick up any
 * change made in the meantime.
 */
export class SlottedLinkController implements ReactiveController {
  private readonly observer: MutationObserver;

  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement,
    { deepIn }: SlottedLinkControllerOptions = {},
  ) {
    host.addController(this);
    /** Whether `node` is inside (or is) a child of the host matching `deepIn`. */
    const inWatchedChild = (node: Node): boolean => {
      if (!deepIn) return false;
      let child: Node | null = node;
      while (child && child.parentNode !== host) child = child.parentNode;
      // Node type, not `instanceof`: a title made in a same-origin iframe
      // has that window's Element class.
      return child?.nodeType === ELEMENT_NODE && (child as Element).matches(deepIn);
    };
    this.observer = new MutationObserver((records) => {
      const relevant = records.some(
        (record) =>
          (record.type === 'childList'
            ? record.target === host
            : record.target.parentNode === host) || inWatchedChild(record.target),
      );
      if (relevant) host.requestUpdate();
    });
  }

  hostConnected(): void {
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      attributeFilter: ['href'],
    });
    this.host.requestUpdate();
  }

  hostDisconnected(): void {
    this.observer.disconnect();
  }
}
