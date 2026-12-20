import { tokens } from '@ghds/tokens';
import { type CSSProperties, createContext, type ReactNode, useId, useMemo } from 'react';

export interface RadioGroupContextValue {
  readonly name: string;
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly disabled?: boolean;
}

/** Read by each `Radio` inside a `RadioGroup`. */
export const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export interface RadioGroupProps {
  /**
   * Shared `name` for the underlying native radio inputs. Auto-generated when
   * omitted. Native mutual exclusivity and arrow-key roving need every `Radio`
   * in the group to share one `name`, and the group passes it down so a
   * consumer doesn't repeat it on each `Radio`.
   */
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Accessible name for the group, rendered as a visible `<legend>`. */
  label?: string;
  /** Direction to stack child radios. Defaults to `'column'`. */
  layout?: 'row' | 'column';
  /** Disables every radio in the group. */
  disabled?: boolean;
  children: ReactNode;
}

/**
 * Groups related `Radio` controls under one shared `name`, so only one can be
 * checked at a time. The native `<input type="radio">` behavior (mutual
 * exclusivity, arrow-key roving between radios sharing a `name`) comes with
 * the shared `name`.
 */
export function RadioGroup({
  name,
  value,
  onValueChange,
  label,
  layout = 'column',
  disabled,
  children,
}: RadioGroupProps) {
  const reactId = useId();
  const groupName = name ?? reactId;

  const fieldsetStyle: CSSProperties = {
    border: 'none',
    margin: 0,
    padding: 0,
  };

  const listStyle: CSSProperties = {
    display: 'flex',
    flexDirection: layout === 'row' ? 'row' : 'column',
    gap: tokens.sys.spacing.sm,
  };

  const contextValue = useMemo(
    () => ({ name: groupName, value, onValueChange, disabled }),
    [groupName, value, onValueChange, disabled],
  );

  return (
    <fieldset style={fieldsetStyle}>
      {label !== undefined && <legend>{label}</legend>}
      <div style={listStyle}>
        <RadioGroupContext.Provider value={contextValue}>{children}</RadioGroupContext.Provider>
      </div>
    </fieldset>
  );
}
