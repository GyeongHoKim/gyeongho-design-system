const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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
  const body = `[^}]*`;
  const color = `color:\\s*var\\(${escapeRegExp(variable)}\\)`;
  const opacity = `opacity:\\s*1\\s*;`;
  const rule = new RegExp(
    `(?:^|\\}|\\*/)\\s*${escapeRegExp(selector)}\\s*\\{(?=${body}${color})(?=${body}${opacity})${body}\\}`,
  );
  return rule.test(cssText);
}

/** The bodies of every rule for exactly `selector` in `cssText`, in source order. */
export function ruleBodies(cssText: string, selector: string): string[] {
  // The boundary is a lookbehind, so a rule's closing brace stays available as
  // the boundary of an adjacent rule.
  const rule = new RegExp(`(?<=^|\\}|\\*/)\\s*${escapeRegExp(selector)}\\s*\\{([^}]*)\\}`, 'g');
  return [...cssText.matchAll(rule)].map((match) => match[1] ?? '');
}

/** True when a rule body sets `property` to `var(<variable>)`. */
export function bodyDeclares(body: string, property: string, variable: string): boolean {
  return new RegExp(
    `(?:^|;|\\s)${escapeRegExp(property)}:\\s*var\\(${escapeRegExp(variable)}\\)`,
  ).test(body);
}

/** True when a rule for exactly `selector` sets `property` to `var(<variable>)`. */
export function declares(
  cssText: string,
  selector: string,
  property: string,
  variable: string,
): boolean {
  return ruleBodies(cssText, selector).some((body) => bodyDeclares(body, property, variable));
}

export interface CssRule {
  selectors: string[];
  body: string;
}

/**
 * Every rule in `cssText` with its selector list split apart, in source order.
 * Rules inside `@media` and similar blocks are listed as if they were top level.
 */
export function cssRules(cssText: string): CssRule[] {
  const css = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((match) => ({
    selectors: (match[1] ?? '').split(',').map((selector) => selector.trim()),
    body: match[2] ?? '',
  }));
}

/** The `[property, value]` pairs of a rule body, in source order. */
export function declarations(body: string): [string, string][] {
  return body
    .split(';')
    .map((declaration) => declaration.trim())
    .filter((declaration) => declaration.includes(':'))
    .map((declaration) => {
      const colon = declaration.indexOf(':');
      return [declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim()];
    });
}

/**
 * The value the cascade gives `property` for `selector`: the last declaration
 * in any rule whose selector list includes `selector` exactly.
 */
export function lastValueFor(
  cssText: string,
  selector: string,
  property: string,
): string | undefined {
  let value: string | undefined;
  for (const rule of cssRules(cssText)) {
    if (!rule.selectors.includes(selector)) {
      continue;
    }
    for (const [name, declared] of declarations(rule.body)) {
      if (name === property) {
        value = declared;
      }
    }
  }
  return value;
}

/**
 * The position of the first rule whose selector list includes `selector` and
 * whose body passes `predicate`, or -1. Comparing two positions tells which
 * rule wins when both match at equal specificity.
 */
export function ruleIndex(
  cssText: string,
  selector: string,
  predicate: (body: string) => boolean,
): number {
  return cssRules(cssText).findIndex(
    (rule) => rule.selectors.includes(selector) && predicate(rule.body),
  );
}
