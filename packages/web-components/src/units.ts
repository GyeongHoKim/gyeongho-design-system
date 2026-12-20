/**
 * The number in a px length such as a token dimension (`"2px"` → `2`), for
 * SVG geometry and floating-ui offsets that take bare numbers. A value that
 * does not parse becomes 0, so a broken token draws a flat shape instead of
 * `NaN` paths.
 */
export function toPx(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}
