import {
  type FocusEvent,
  type FocusEventHandler,
  type MouseEvent,
  type MouseEventHandler,
  useState,
} from 'react';

export interface FocusHandlers<E extends Element> {
  onFocus?: FocusEventHandler<E>;
  onBlur?: FocusEventHandler<E>;
}

export interface InteractionHandlers<E extends Element> extends FocusHandlers<E> {
  onMouseEnter?: MouseEventHandler<E>;
  onMouseLeave?: MouseEventHandler<E>;
}

/**
 * Tracks focus for a control that paints its own focus state. The returned
 * handlers update the state and then call the consumer's, so spread them in
 * place of the consumer's `onFocus` and `onBlur`.
 */
export function useFocusState<E extends Element>({ onFocus, onBlur }: FocusHandlers<E>) {
  const [focused, setFocused] = useState(false);
  return {
    focused,
    handlers: {
      onFocus: (event: FocusEvent<E>) => {
        setFocused(true);
        onFocus?.(event);
      },
      onBlur: (event: FocusEvent<E>) => {
        setFocused(false);
        onBlur?.(event);
      },
    },
  };
}

/** {@link useFocusState} plus hover, for controls that also paint a hover state. */
export function useInteractionState<E extends Element>({
  onMouseEnter,
  onMouseLeave,
  ...focusHandlers
}: InteractionHandlers<E>) {
  const [hovered, setHovered] = useState(false);
  const focus = useFocusState(focusHandlers);
  return {
    hovered,
    focused: focus.focused,
    handlers: {
      onMouseEnter: (event: MouseEvent<E>) => {
        setHovered(true);
        onMouseEnter?.(event);
      },
      onMouseLeave: (event: MouseEvent<E>) => {
        setHovered(false);
        onMouseLeave?.(event);
      },
      ...focus.handlers,
    },
  };
}
