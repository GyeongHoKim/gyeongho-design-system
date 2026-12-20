import { useState } from 'react';

export interface ControllableStateOptions<T, Next extends T> {
  /** The parent's value. Leave it `undefined` to let the component keep its own. */
  value: T | undefined;
  defaultValue: T | (() => T);
  onChange?: (next: Next) => void;
}

/**
 * State that a parent may control. The setter stores the value only while
 * `value` is `undefined`, and always reports it to `onChange`, so a controlled
 * component shows a change only once the parent passes it back.
 *
 * `Next` narrows what the setter takes, for a field that can start empty but
 * that the user can only fill, such as a date picker.
 */
export function useControllableState<T, Next extends T = T>({
  value,
  defaultValue,
  onChange,
}: ControllableStateOptions<T, Next>): [T, (next: Next) => void] {
  const [internal, setInternal] = useState<T>(defaultValue);
  const controlled = value !== undefined;

  const setValue = (next: Next) => {
    if (!controlled) {
      setInternal(next);
    }
    onChange?.(next);
  };

  return [controlled ? value : internal, setValue];
}
