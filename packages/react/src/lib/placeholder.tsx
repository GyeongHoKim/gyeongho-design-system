import type { CSSProperties, ReactElement } from 'react';

/**
 * Inline styles cannot reach `::placeholder`, so the fields share one rule
 * that reads the colour from a custom property set inline on each control
 * (GHD-108). The colour itself is always a token (`cssVars.comp.*`), so it
 * follows the theme like every other component colour.
 */
const PLACEHOLDER_COLOR_PROPERTY = '--ghds-placeholder-color';

const PLACEHOLDER_RULE = `[data-ghds-placeholder]::placeholder{color:var(${PLACEHOLDER_COLOR_PROPERTY});opacity:1}`;

/** Spread on an `<input>` / `<textarea>` so the shared placeholder rule applies to it. */
export const PLACEHOLDER_ATTRIBUTES = { 'data-ghds-placeholder': '' } as const;

/** The inline style that sets a control's placeholder colour. Merge it into the control's style. */
export function placeholderColor(color: string): CSSProperties {
  // React's CSSProperties has no index signature for custom properties.
  return { [PLACEHOLDER_COLOR_PROPERTY]: color } as CSSProperties;
}

/**
 * Renders the shared placeholder rule. React 19 hoists it into `<head>` once,
 * however many fields render it (`href` + `precedence`), on the server too;
 * React 18 renders it in place, which applies the same rule.
 * `opacity: 1` undoes the translucency some browsers give placeholders.
 */
export function PlaceholderStyle(): ReactElement {
  return (
    <style href="ghds-placeholder" precedence="ghds">
      {PLACEHOLDER_RULE}
    </style>
  );
}
