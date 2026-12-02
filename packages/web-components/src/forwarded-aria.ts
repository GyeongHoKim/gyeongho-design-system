/**
 * Host ARIA attributes a form control forwards to its inner control element,
 * the way gh-button forwards its host ARIA. This is how a wrapping
 * `gh-form-field` names and describes the control (GHD-106).
 */
export const FORWARDED_ARIA = ['aria-label', 'aria-description'] as const;

/** Whether `name` is one of {@link FORWARDED_ARIA}. */
export function isForwardedAria(name: string): boolean {
  return (FORWARDED_ARIA as readonly string[]).includes(name);
}
