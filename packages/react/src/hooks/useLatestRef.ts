import { type RefObject, useInsertionEffect, useRef } from 'react';

/**
 * A ref to the value from the latest render, for a listener or effect that must not
 * resubscribe when the value changes. The insertion effect writes it during the commit,
 * so a layout effect or a `MutationObserver` callback reacting to that commit already
 * sees the new value.
 */
export function useLatestRef<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useInsertionEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}
