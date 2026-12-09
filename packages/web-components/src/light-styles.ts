/**
 * Styles a component needs on its consumer's light-DOM content, which its
 * shadow styles cannot reach past a slotted element (`::slotted()` matches the
 * slotted element only, not its descendants) (GHD-83).
 *
 * Adds `cssText` once per root the host is rendered in: the document, or the
 * shadow root of a component that renders the host, where document styles do
 * not apply. Like Lit's own styles, it adopts a constructable stylesheet where
 * the root supports one (a Content Security Policy that blocks inline styles
 * does not apply to those) and falls back to a `<style>` element.
 *
 * Keep the selectors scoped to the component's tag and to attributes the
 * component sets, so the styles never apply to content it does not manage.
 *
 * @param host     The element whose root gets the styles.
 * @param key      Names the styles, so each root gets them once.
 * @param cssText  The styles.
 */
export function addLightStyles(host: Element, key: string, cssText: string): void {
  if (!host.isConnected) return;
  const root = host.getRootNode();
  if (!(root instanceof Document || root instanceof ShadowRoot)) return;

  if (canAdopt(root)) {
    // One sheet per key, shared by every root, as Lit shares its styles.
    let sheet = sheets.get(key);
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(cssText);
      sheets.set(key, sheet);
    }
    if (!root.adoptedStyleSheets.includes(sheet)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    }
    return;
  }
  const container = root instanceof Document ? root.head : root;
  if (container.querySelector(`style[data-ghds-light-styles="${key}"]`)) return;
  const style = (root instanceof Document ? root : root.ownerDocument).createElement('style');
  style.dataset.ghdsLightStyles = key;
  // Lit's nonce for its own fallback styles, for a Content Security Policy
  // that allows only inline styles carrying it.
  const nonce = (globalThis as { litNonce?: string }).litNonce;
  if (nonce !== undefined) style.setAttribute('nonce', nonce);
  style.textContent = cssText;
  container.append(style);
}

/** The constructable sheet for each key. */
const sheets = new Map<string, CSSStyleSheet>();

function canAdopt(root: Document | ShadowRoot): boolean {
  return (
    'adoptedStyleSheets' in root &&
    typeof (CSSStyleSheet.prototype as Partial<CSSStyleSheet>).replaceSync === 'function'
  );
}
