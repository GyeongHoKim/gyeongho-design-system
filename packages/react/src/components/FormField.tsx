import { tokens } from '@ghds/tokens';
import { Label } from '@radix-ui/react-label';
import { type CSSProperties, type ReactNode, useMemo } from 'react';
import { useFieldId } from '../hooks/useFieldId.js';
import { cssVars } from '../lib/cssVars.js';
import { FormFieldContext, type FormFieldContextValue } from '../lib/formFieldContext.js';

export { FormFieldContext, type FormFieldContextValue };

export interface FormFieldProps {
  /** Visible label for the wrapped control. */
  label?: string;
  /** Non-error descriptive text, always shown regardless of error state. */
  helperText?: string;
  /** Error message. When set, the wrapped control is marked invalid. */
  error?: string;
  /** Id applied to the wrapped control (and used to derive helper/error ids). */
  id?: string;
  /** A single form control — reads id/aria-invalid/aria-describedby from context. */
  children: ReactNode;
}

/**
 * Wraps one form control in a Label, helper text and error text, and passes the
 * id, `aria-invalid` and `aria-describedby` to it through context. Input,
 * Textarea and NativeSelect read that context; other controls get the text
 * around them but nothing wired in.
 *
 * Prefer giving `label` and `error` to FormField. A control's own `label` or
 * `error` still renders when FormField has none (see `useFormFieldWiring`).
 */
export function FormField({ label, helperText, error, id, children }: FormFieldProps) {
  const fieldId = useFieldId(id);
  const helperId = `${fieldId}-helper`;
  const errorId = `${fieldId}-error`;
  const hasHelperText = helperText !== undefined && helperText !== '';
  const hasError = error !== undefined && error !== '';

  const describedByIds = useMemo(() => {
    const ids: string[] = [];
    if (hasHelperText) {
      ids.push(helperId);
    }
    if (hasError) {
      ids.push(errorId);
    }
    return ids;
  }, [hasHelperText, hasError, helperId, errorId]);

  const hasLabel = label !== undefined && label !== '';

  const contextValue = useMemo<FormFieldContextValue>(
    () => ({ id: fieldId, describedByIds, invalid: hasError, hasLabel }),
    [fieldId, describedByIds, hasError, hasLabel],
  );

  const fieldStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.sys.spacing.xs,
    fontFamily: tokens.sys.typography.body.fontFamily,
  };

  const labelStyle: CSSProperties = {
    color: cssVars.sys.color.text.primary,
    fontFamily: tokens.sys.typography.label.fontFamily,
    fontSize: tokens.sys.typography.label.fontSize,
    fontWeight: tokens.sys.typography.label.fontWeight,
    lineHeight: String(tokens.sys.typography.label.lineHeight),
  };

  const helperStyle: CSSProperties = {
    color: cssVars.sys.color.text.secondary,
    fontFamily: tokens.sys.typography.caption.fontFamily,
    fontSize: tokens.sys.typography.caption.fontSize,
    fontWeight: tokens.sys.typography.caption.fontWeight,
    lineHeight: String(tokens.sys.typography.caption.lineHeight),
  };

  const errorStyle: CSSProperties = {
    color: cssVars.sys.color.text.danger,
    fontFamily: tokens.sys.typography.caption.fontFamily,
    fontSize: tokens.sys.typography.caption.fontSize,
    fontWeight: tokens.sys.typography.caption.fontWeight,
    lineHeight: String(tokens.sys.typography.caption.lineHeight),
  };

  return (
    <div style={fieldStyle}>
      {hasLabel && (
        <Label htmlFor={fieldId} style={labelStyle}>
          {label}
        </Label>
      )}
      <FormFieldContext.Provider value={contextValue}>{children}</FormFieldContext.Provider>
      {hasHelperText && (
        <span id={helperId} style={helperStyle}>
          {helperText}
        </span>
      )}
      {hasError && (
        <span id={errorId} role="alert" style={errorStyle}>
          {error}
        </span>
      )}
    </div>
  );
}
