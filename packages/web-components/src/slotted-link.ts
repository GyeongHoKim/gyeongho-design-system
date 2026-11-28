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
 * Re-renders its host whenever the result of {@link slottedLink} may change.
 *
 * `slotchange` alone misses two cases: a child anchor gaining or losing `href`
 * (an attribute change never reassigns a slot), and a child added to or removed
 * from a different slot than the one listening (e.g. a `gh-card` title heading).
 * A MutationObserver on the host's children covers both.
 */
export class SlottedLinkController implements ReactiveController {
  private readonly observer: MutationObserver;

  constructor(private readonly host: ReactiveControllerHost & HTMLElement) {
    host.addController(this);
    this.observer = new MutationObserver((records) => {
      const relevant = records.some((record) =>
        record.type === 'childList' ? record.target === host : record.target.parentNode === host,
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
  }

  hostDisconnected(): void {
    this.observer.disconnect();
  }
}
