import { isValidElement, type ReactNode, type Ref } from 'react';

/**
 * The ref a consumer put on an element, so a component that clones the
 * element can keep it. React 19 passes it in props and warns when
 * `element.ref` is read. React 18 keeps it only on the element, and its
 * development build puts a getter on `props.ref` that warns when read, so
 * only a plain `props.ref` value counts.
 */
export function elementRef(node: ReactNode): Ref<unknown> | undefined {
  if (!isValidElement(node)) {
    return undefined;
  }
  const propsRef = Object.getOwnPropertyDescriptor(node.props, 'ref');
  if (propsRef && 'value' in propsRef) {
    return propsRef.value;
  }
  return (node as { ref?: Ref<unknown> }).ref;
}
