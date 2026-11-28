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
