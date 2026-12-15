import { createMediaQueryHook } from './createMediaQueryHook.js';

/**
 * Whether the browser is in high contrast mode (`forced-colors: active`). Only
 * for what neither the tokens nor `lib/forcedColors.ts` can express as a style.
 */
export const useForcedColors = createMediaQueryHook('(forced-colors: active)', false);
