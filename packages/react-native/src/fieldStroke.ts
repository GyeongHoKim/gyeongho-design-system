import type { Theme } from './theme/theme.js';

/** The state {@link fieldStrokeColor} reads. */
export interface FieldStrokeState {
  disabled: boolean;
  focused: boolean;
}

/**
 * The outline colour of a text field: Input and Textarea draw theirs from the
 * `sys.color.border` tokens. A disabled field keeps the subtle border even
 * while it has the focus.
 */
export function fieldStrokeColor(theme: Theme, { disabled, focused }: FieldStrokeState): string {
  if (disabled) {
    return theme.colors.borderSubtle;
  }
  return focused ? theme.colors.borderFocus : theme.colors.borderDefault;
}
