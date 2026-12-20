import { vi } from 'vitest';

/**
 * Replaces `window.matchMedia` with a stub that answers every query with `matches`.
 * Flip it with `set`, which also notifies the change listeners. Undo it with
 * `vi.unstubAllGlobals()`.
 */
export function stubMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  const query = {
    get matches() {
      return matches;
    },
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal('matchMedia', () => query);
  return {
    set(next: boolean) {
      matches = next;
      for (const listener of listeners) listener();
    },
    listenerCount: () => listeners.size,
  };
}
