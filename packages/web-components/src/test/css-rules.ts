/** The `cssText` of a component's static styles, flattened to one string. */
export function cssTextOf(styles: unknown): string {
  return ([styles] as unknown[])
    .flat(Infinity)
    .map((rule) => (rule as { cssText: string }).cssText)
    .join('\n');
}

/**
 * True when `cssText` holds a rule for exactly `selector` that paints the text
 * with `var(<variable>)` at full opacity (GHD-108 placeholder rules). The selector
 * must start the rule (after a `}`, a comment or the start of the text), so a
 * descendant selector that merely ends with it does not count.
 */
export function paintsWithFullOpacity(
  cssText: string,
  selector: string,
  variable: string,
): boolean {
  const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const body = `[^}]*`;
  const color = `color:\\s*var\\(${escapeRegExp(variable)}\\)`;
  const opacity = `opacity:\\s*1\\s*;`;
  const rule = new RegExp(
    `(?:^|\\}|\\*/)\\s*${escapeRegExp(selector)}\\s*\\{(?=${body}${color})(?=${body}${opacity})${body}\\}`,
  );
  return rule.test(cssText);
}
