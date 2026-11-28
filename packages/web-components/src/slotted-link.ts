/**
 * The consumer's light-DOM link for a component that supports one (GHD-71).
 *
 * Returns the host's only element child in the default slot (children with a
 * `slot` attribute are ignored) when it is an `<a href>`, otherwise `null`.
 * Because the anchor is authored in light DOM, it is in the static HTML before
 * any JavaScript runs: crawlers and no-JS visitors get a real link, and the
 * component only styles it once it upgrades.
 */
export function slottedLink(host: HTMLElement): HTMLAnchorElement | null {
  const children = Array.from(host.children).filter((child) => !child.hasAttribute('slot'));
  if (children.length !== 1) {
    return null;
  }
  const [only] = children;
  return only instanceof HTMLAnchorElement && only.hasAttribute('href') ? only : null;
}
