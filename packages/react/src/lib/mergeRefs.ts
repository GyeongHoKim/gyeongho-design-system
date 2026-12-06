import { type MutableRefObject, type Ref, type RefCallback, version } from 'react';

/** React 19 runs the cleanup a callback ref returns, instead of calling it with null. */
const REF_CLEANUP_SUPPORTED = Number.parseInt(version, 10) >= 19;

/**
 * {@link mergeRefs} with the cleanup support chosen explicitly. With
 * `cleanupSupported`, the merged ref returns a cleanup that detaches each ref
 * the way React would: it runs the cleanup a callback ref returned, or calls
 * the ref with null, and clears object refs. Without it (React 18), React
 * calls the merged ref with null, which is passed on to every ref.
 */
export function composeRefs<T>(
  refs: ReadonlyArray<Ref<T> | undefined>,
  cleanupSupported: boolean,
): RefCallback<T> {
  return (node: T | null) => {
    const cleanups: Array<() => void> = [];
    for (const ref of refs) {
      if (typeof ref === 'function') {
        const cleanup = ref(node);
        cleanups.push(typeof cleanup === 'function' ? cleanup : () => ref(null));
      } else if (ref !== null && ref !== undefined) {
        const objectRef = ref as MutableRefObject<T | null>;
        objectRef.current = node;
        cleanups.push(() => {
          objectRef.current = null;
        });
      }
    }
    if (!cleanupSupported || node === null) {
      return undefined;
    }
    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  };
}

/**
 * Compose several React refs into a single callback ref. Used to attach both the
 * `useSketch` measuring ref and any caller-forwarded ref to the same node. On
 * React 19 the cleanups that callback refs return still run.
 */
export function mergeRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  return composeRefs(refs, REF_CLEANUP_SUPPORTED);
}
