import { type Ref, type RefCallback, useMemo } from 'react';
import { mergeRefs } from '../lib/mergeRefs.js';

/**
 * {@link mergeRefs} that keeps the same callback while the refs stay the same.
 * A new callback on each render would make React detach and reattach every
 * ref, which calls a consumer's callback ref again and restarts the sketch's
 * ResizeObserver. Pass the same number of refs on every render.
 */
export function useMergedRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the refs are the dependencies, and their count never changes.
  return useMemo(() => mergeRefs(...refs), refs);
}
