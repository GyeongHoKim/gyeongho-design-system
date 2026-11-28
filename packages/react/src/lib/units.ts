/**
 * Parse the numeric part of a token dimension string (`"2px"` → `2`). Tokens are
 * the source of the value; this only adapts the unit-suffixed web string into
 * the bare number that SVG geometry/attributes need.
 */
export function toPx(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

/** A number (px in React styles) or a single px length string, else `undefined`. */
function pxLength(value: string | number): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.max(0, value) : undefined;
  }
  // CSS requires the unit on any non-zero length.
  const match = /^\s*(?:(\d*\.?\d+)px|(0))\s*$/.exec(value);
  const n = match?.[1] ?? match?.[2];
  return n === undefined ? undefined : Number.parseFloat(n);
}

/**
 * The corner radius (px) a sketch outline should trace for a root whose inline
 * `borderRadius` defaults to a token but may be overridden by a caller's
 * `style.borderRadius`. A number (React treats it as px) or a single px length
 * string is honoured; anything that cannot be resolved without layout (`%`,
 * `rem`, `var(…)`, multi-value shorthands) falls back to the token radius.
 */
export function outlineRadius(override: string | number | undefined, fallback: string): number {
  return (override === undefined ? undefined : pxLength(override)) ?? toPx(fallback);
}
