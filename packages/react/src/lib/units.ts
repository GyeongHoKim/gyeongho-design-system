/**
 * Parse the numeric part of a token dimension string (`"2px"` → `2`). Tokens are
 * the source of the value; this only adapts the unit-suffixed web string into
 * the bare number that SVG geometry/attributes need.
 */
export function toPx(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

/** `12`, `12.5` or `.5`: unambiguous alternatives, so matching is linear. */
const UNSIGNED_DECIMAL = /^(?:\d+(?:\.\d+)?|\.\d+)$/;

/** A number (px in React styles) or a single px length string, else `undefined`. */
function pxLength(value: string | number): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.max(0, value) : undefined;
  }
  // CSS requires the unit on any non-zero length. Parsed without the old
  // `\d*\.?\d+px` regex, which backtracks polynomially on long digit runs
  // (CodeQL js/polynomial-redos).
  const trimmed = value.trim();
  if (trimmed === '0') return 0;
  if (!trimmed.endsWith('px')) return undefined;
  const digits = trimmed.slice(0, -2);
  return UNSIGNED_DECIMAL.test(digits) ? Number.parseFloat(digits) : undefined;
}

/**
 * The corner radius (px) a sketch outline should trace for a root whose inline
 * `borderRadius` defaults to a token but may be overridden by a caller's
 * `style.borderRadius`. A number (React treats it as px) or a single px length
 * string is honoured; anything that cannot be resolved without layout (`%`,
 * `rem`, `var(…)`, multi-value shorthands) falls back to the token radius.
 */
export function outlineRadius(
  override: string | number | null | undefined,
  fallback: string,
): number {
  // `null` is how a JavaScript caller clears a style; React DOM treats it as unset.
  return (override == null ? undefined : pxLength(override)) ?? toPx(fallback);
}
