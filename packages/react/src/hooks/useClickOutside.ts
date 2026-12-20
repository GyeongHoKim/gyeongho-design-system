import { type RefObject, useEffect } from 'react';
import { useLatestRef } from './useLatestRef.js';

/**
 * Calls `onOutside` when a `pointerdown` lands outside every element in `refs`, while
 * `active` is true. It listens for `pointerdown` because that fires before the trigger's
 * own click handler, which avoids a race where an outside click reopens the trigger.
 *
 * `refs` and `onOutside` can be new on every render without re-adding the listener.
 */
export function useClickOutside(
  refs: ReadonlyArray<RefObject<Element | null>>,
  active: boolean,
  onOutside: () => void,
): void {
  const latestRefs = useLatestRef(refs);
  const latestOnOutside = useLatestRef(onOutside);

  useEffect(() => {
    if (!active) {
      return;
    }
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (latestRefs.current.every((ref) => !ref.current?.contains(target))) {
        latestOnOutside.current();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [active, latestRefs, latestOnOutside]);
}
