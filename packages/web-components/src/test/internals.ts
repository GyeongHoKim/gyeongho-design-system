/** The `ElementInternals` each element got from `attachInternals`, recorded by setup.ts. */
export const recordedInternals = new WeakMap<HTMLElement, ElementInternals>();

/** The internals an element attached, so tests can read its role and ARIA state. */
export function internalsOf(element: HTMLElement): ElementInternals {
  const internals = recordedInternals.get(element);
  if (!internals) {
    throw new Error(`<${element.localName}> has not called attachInternals`);
  }
  return internals;
}
