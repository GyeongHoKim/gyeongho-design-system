import { isValidElement, type ReactNode, type Ref } from 'react';

/**
 * The ref a consumer put on an element, so a component that clones the
 * element can keep it. React 19 passes it in props and warns when
 * `element.ref` is read; React 18 keeps it only on the element.
 */
export function elementRef(node: ReactNode): Ref<unknown> | undefined {
  if (!isValidElement(node)) {
    return undefined;
  }
  return (node.props as { ref?: Ref<unknown> }).ref ?? (node as { ref?: Ref<unknown> }).ref;
}
