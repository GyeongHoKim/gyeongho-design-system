import { type CSSProperties, type ReactElement, useInsertionEffect, version } from 'react';

/**
 * Inline styles cannot reach `::placeholder`, so the fields share one rule
 * that reads the colour from a custom property set inline on each control
 * (GHD-108). The colour itself is always a token (`cssVars.comp.*`), so it
 * follows the theme like every other component colour.
 */
const PLACEHOLDER_COLOR_PROPERTY = '--ghds-placeholder-color';

const PLACEHOLDER_RULE = `[data-ghds-placeholder]::placeholder{color:var(${PLACEHOLDER_COLOR_PROPERTY});opacity:1}`;

/** Marks the `<style>` that {@link installPlaceholderRule} adds, so it is added once. */
const INSTALLED_RULE_ATTRIBUTE = 'data-ghds-placeholder-rule';

/** Spread on an `<input>` / `<textarea>` so the shared placeholder rule applies to it. */
export const PLACEHOLDER_ATTRIBUTES = { 'data-ghds-placeholder': '' } as const;

/** The inline style that sets a control's placeholder colour. Merge it into the control's style. */
export function placeholderColor(color: string): CSSProperties {
  // React's CSSProperties has no index signature for custom properties.
  return { [PLACEHOLDER_COLOR_PROPERTY]: color } as CSSProperties;
}

/**
 * True when this React version hoists `<style href precedence>` into `<head>`
 * (React 19 and later). React 18 renders it in place instead.
 */
export function rendersHoistedStyles(reactVersion: string): boolean {
  return Number.parseInt(reactVersion, 10) >= 19;
}

/** Adds the shared rule to the document's `<head>`, once. */
export function installPlaceholderRule(doc: Document): void {
  if (doc.head.querySelector(`style[${INSTALLED_RULE_ATTRIBUTE}]`)) {
    return;
  }
  const style = doc.createElement('style');
  style.setAttribute(INSTALLED_RULE_ATTRIBUTE, '');
  style.textContent = PLACEHOLDER_RULE;
  doc.head.appendChild(style);
}

function HoistedPlaceholderStyle(): ReactElement {
  return (
    <style href="ghds-placeholder" precedence="ghds">
      {PLACEHOLDER_RULE}
    </style>
  );
}

function InstalledPlaceholderStyle(): null {
  useInsertionEffect(() => {
    installPlaceholderRule(document);
  }, []);
  return null;
}

/**
 * Renders the shared placeholder rule without adding an element to the field.
 * React 19 hoists the `<style>` into `<head>` once, however many fields render
 * it (`href` + `precedence`), on the server too. React 18 would render it in
 * place, between the field's own elements (an InputGroup addon and its input),
 * so there the rule is added to `<head>` on the client instead; server HTML
 * from React 18 shows the browser's placeholder colour until hydration.
 * `opacity: 1` undoes the translucency some browsers give placeholders.
 */
export const PlaceholderStyle: () => ReactElement | null = rendersHoistedStyles(version)
  ? HoistedPlaceholderStyle
  : InstalledPlaceholderStyle;
