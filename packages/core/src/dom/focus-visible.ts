/**
 * Whether a focused element should show a focus ring (`:focus-visible`). An
 * engine that does not know the selector throws, and then the ring is shown.
 */
export function matchesFocusVisible(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}
