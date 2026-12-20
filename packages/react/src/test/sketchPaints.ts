/** The `fill` or `stroke` of every sketch path drawn inside `root`. */
export function sketchPaints(root: Element, attribute: 'fill' | 'stroke'): (string | null)[] {
  return [...root.querySelectorAll('svg path')].map((path) => path.getAttribute(attribute));
}
