import { tokens } from '@ghds/tokens';
import type { CSSProperties } from 'react';

type Typography = typeof tokens.sys.typography;

/** The typography roles that set a whole text style. `tracking` only holds letter spacing. */
export type TextRole = {
  [K in keyof Typography]: Typography[K] extends { fontFamily: string } ? K : never;
}[keyof Typography];

/**
 * The font family, size and line height of a typography role. Pass
 * `weight: true` to add the role's font weight; without it the text inherits
 * its weight from the parent.
 */
export function textStyle(
  role: TextRole,
  { weight = false }: { weight?: boolean } = {},
): CSSProperties {
  const { fontFamily, fontSize, fontWeight, lineHeight } = tokens.sys.typography[role];
  return {
    fontFamily,
    fontSize,
    ...(weight && { fontWeight }),
    lineHeight: String(lineHeight),
  };
}
