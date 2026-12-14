import { createMediaQueryHook } from './createMediaQueryHook.js';

/**
 * Whether the user asks for reduced motion (`prefers-reduced-motion: reduce`).
 * Follows OS setting changes live. Returns `true` on the server, which renders
 * without motion until the client corrects it after hydration, and `false` where
 * `matchMedia` is unavailable.
 */
export const usePrefersReducedMotion = createMediaQueryHook(
  '(prefers-reduced-motion: reduce)',
  true,
);
