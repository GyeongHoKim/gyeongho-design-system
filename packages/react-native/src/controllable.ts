import { useCallback, useState } from 'react';

interface ControllableStateOptions<T> {
  /** The controlled value. `undefined` leaves the component in charge of its own state. */
  value: T | undefined;
  defaultValue?: T;
  onChange?: (next: T) => void;
}

/**
 * State for a prop pair like `value`/`defaultValue`. The setter always calls
 * `onChange`, but only moves the stored value when the parent is not
 * controlling it, so a controlled component waits for the parent to pass the
 * new value back.
 */
export function useControllableState<T>(
  options: ControllableStateOptions<T> & { defaultValue: T },
): [T, (next: T) => void];
export function useControllableState<T>(
  options: ControllableStateOptions<T>,
): [T | undefined, (next: T) => void];
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: ControllableStateOptions<T>): [T | undefined, (next: T) => void] {
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;

  const setValue = useCallback(
    (next: T) => {
      if (!controlled) {
        setInternal(next);
      }
      onChange?.(next);
    },
    [controlled, onChange],
  );

  return [controlled ? value : internal, setValue];
}
