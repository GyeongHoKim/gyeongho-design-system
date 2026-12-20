import { createContext } from 'react';

export interface FormFieldContextValue {
  readonly id: string;
  /** Ids of the helper and error text FormField renders, joined into the control's `aria-describedby`. */
  readonly describedByIds: readonly string[];
  readonly invalid: boolean;
  /** Whether FormField was given a `label`. See `useFormFieldWiring`. */
  readonly hasLabel: boolean;
}

/** Read by the controls that support FormField (Input, Textarea, NativeSelect). */
export const FormFieldContext = createContext<FormFieldContextValue | null>(null);
