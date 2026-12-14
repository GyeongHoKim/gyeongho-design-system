import { useSyncExternalStore } from 'react';

/**
 * Makes a hook that tells whether `query` matches and follows changes live. It
 * returns `serverValue` on the server, which cannot know the user's settings, and
 * `false` where `matchMedia` is unavailable.
 */
export function createMediaQueryHook(query: string, serverValue: boolean): () => boolean {
  const mediaQuery = (): MediaQueryList | null =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query)
      : null;
  const subscribe = (onChange: () => void): (() => void) => {
    const list = mediaQuery();
    if (!list) return () => {};
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  };
  const getSnapshot = (): boolean => mediaQuery()?.matches ?? false;
  const getServerSnapshot = (): boolean => serverValue;
  return () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
