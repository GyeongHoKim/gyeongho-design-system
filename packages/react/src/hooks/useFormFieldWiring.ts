import { useContext } from 'react';
import { FormFieldContext } from '../lib/formFieldContext.js';
import { useFieldId } from './useFieldId.js';

export interface FormFieldWiring {
  /** Id to render on the control — the wrapping `FormField`'s id when present. */
  readonly fieldId: string;
  /** Id of this control's own error text, if it renders one (see `showOwnError`). */
  readonly errorId: string;
  /** Whether the control should render as invalid (`aria-invalid`). */
  readonly hasError: boolean;
  /** Value for `aria-describedby`, or `undefined` if nothing describes the control. */
  readonly describedBy: string | undefined;
  /** Whether the control should render its own `label`. */
  readonly showLabel: boolean;
  /** Whether the control should render its own error text/span. */
  readonly showOwnError: boolean;
}

/**
 * Resolves a form control's id, label and error wiring from a wrapping
 * FormField, or from its own props when there is none. FormField's id and
 * invalid state win, because its Label already points at its id. The
 * control's own label or error still renders when FormField has none.
 */
export function useFormFieldWiring(
  id: string | undefined,
  label: string | undefined,
  error: string | undefined,
): FormFieldWiring {
  const formField = useContext(FormFieldContext);
  const ownId = useFieldId(id);
  const fieldId = formField?.id ?? ownId;
  const errorId = `${fieldId}-error`;
  const hasOwnError = error !== undefined && error !== '';
  const formFieldInvalid = formField?.invalid ?? false;
  const hasError = formFieldInvalid || hasOwnError;
  const showOwnError = hasOwnError && !formFieldInvalid;
  const showLabel = label !== undefined && !(formField?.hasLabel ?? false);

  const describedByIds = formField ? [...formField.describedByIds] : [];
  if (showOwnError) {
    describedByIds.push(errorId);
  }
  const describedBy = describedByIds.length > 0 ? describedByIds.join(' ') : undefined;

  return { fieldId, errorId, hasError, describedBy, showLabel, showOwnError };
}
