// react-native-web drops `accessibilityElementsHidden` (iOS) and
// `importantForAccessibility` (Android), so each hidden view also sets
// `aria-hidden` for the browser.

/** Keeps a view and everything inside it out of the accessibility tree on every platform. */
export const HIDDEN_FROM_ACCESSIBILITY = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

/** The props {@link labelledImageProps} returns. */
export interface LabelledImageProps {
  accessible?: true;
  accessibilityRole?: 'image';
  accessibilityLabel?: string;
  accessibilityElementsHidden?: true;
  importantForAccessibility?: 'no-hide-descendants';
  'aria-hidden'?: true;
}

/**
 * One image named `label`, or hidden with its contents when there is no label.
 * iOS only reads a view's role and label when it is `accessible`.
 *
 * @param label  The image's accessible name.
 */
export function labelledImageProps(label?: string): LabelledImageProps {
  if (label) {
    return { accessible: true, accessibilityRole: 'image', accessibilityLabel: label };
  }
  return { ...HIDDEN_FROM_ACCESSIBILITY, accessibilityLabel: label };
}
