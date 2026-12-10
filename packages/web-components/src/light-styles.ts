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
  // Node types, not `instanceof`: a host in a same-origin iframe belongs to
  // that window, whose Document and ShadowRoot classes are its own.
  const isDocument = root.nodeType === DOCUMENT_NODE;
  if (!isDocument && !(root.nodeType === DOCUMENT_FRAGMENT_NODE && 'host' in root)) return;
  const scope = root as Document | ShadowRoot;
  const doc = isDocument ? (root as Document) : root.ownerDocument;
  const view = doc?.defaultView;
  if (!doc || !view) return;

  if (
    'adoptedStyleSheets' in scope &&
    typeof view.CSSStyleSheet.prototype.replaceSync === 'function'
  ) {
    // One sheet per key and document, shared by every root in it, as Lit
    // shares its styles; a sheet cannot be adopted in another document.
    let byKey = sheets.get(doc);
    if (!byKey) {
      byKey = new Map();
      sheets.set(doc, byKey);
    }
    let sheet = byKey.get(key);
    if (!sheet) {
      sheet = new view.CSSStyleSheet();
      sheet.replaceSync(cssText);
      byKey.set(key, sheet);
    }
    if (!scope.adoptedStyleSheets.includes(sheet)) {
      scope.adoptedStyleSheets = [...scope.adoptedStyleSheets, sheet];
    }
    return;
  }
  const container = isDocument ? doc.head : (root as ShadowRoot);
  if (container.querySelector(`style[data-ghds-light-styles="${key}"]`)) return;
  const style = doc.createElement('style');
  style.dataset.ghdsLightStyles = key;
  // Lit's nonce for its own fallback styles, for a Content Security Policy
  // that allows only inline styles carrying it.
  const nonce = (globalThis as { litNonce?: string }).litNonce;
  if (nonce !== undefined) style.setAttribute('nonce', nonce);
  style.textContent = cssText;
  container.append(style);
}

const DOCUMENT_NODE = 9;
const DOCUMENT_FRAGMENT_NODE = 11;

/** The constructable sheet for each key, per document. */
const sheets = new WeakMap<Document, Map<string, CSSStyleSheet>>();
