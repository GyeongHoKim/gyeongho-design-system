import { useId } from 'react';

/**
 * Returns the caller's `id`, or one from `useId` so server and client HTML agree.
 * Menus use it for their trigger and popup ids as well as form fields.
 */
export function useFieldId(id?: string): string {
  const reactId = useId();
  return id ?? reactId;
}
