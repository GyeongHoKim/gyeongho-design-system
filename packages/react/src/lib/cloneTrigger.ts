import {
  type AriaAttributes,
  cloneElement,
  type HTMLAttributes,
  type ReactElement,
  type Ref,
} from 'react';

type TriggerProps = HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> };

type TriggerHandlers = Pick<
  HTMLAttributes<HTMLElement>,
  'onMouseEnter' | 'onMouseLeave' | 'onFocus' | 'onBlur' | 'onKeyDown' | 'onClick'
>;

export interface TriggerOverrides {
  /** Replaces the trigger's ref, so merge the consumer's ref into it first (see `elementRef`). */
  ref: Ref<HTMLElement>;
  /** Each runs before the trigger's own handler of the same name. */
  handlers?: TriggerHandlers;
  /** Overrides the trigger's own value; a key left out keeps it. */
  attrs?: AriaAttributes;
}

function chain<E>(
  ours: ((event: E) => void) | undefined,
  theirs: ((event: E) => void) | undefined,
): ((event: E) => void) | undefined {
  if (!ours || !theirs) {
    return ours ?? theirs;
  }
  return (event) => {
    ours(event);
    theirs(event);
  };
}

/**
 * Clone the element a component opens an overlay from, adding the
 * component's ref, handlers and ARIA attributes without dropping the
 * consumer's own handlers.
 */
export function cloneTrigger(
  trigger: ReactElement,
  { ref, handlers = {}, attrs }: TriggerOverrides,
): ReactElement {
  // Any element can be a trigger; an overlay needs it to accept DOM handlers and a ref.
  const element = trigger as ReactElement<TriggerProps>;
  const theirs = element.props;
  return cloneElement(element, {
    ...attrs,
    ref,
    onMouseEnter: chain(handlers.onMouseEnter, theirs.onMouseEnter),
    onMouseLeave: chain(handlers.onMouseLeave, theirs.onMouseLeave),
    onFocus: chain(handlers.onFocus, theirs.onFocus),
    onBlur: chain(handlers.onBlur, theirs.onBlur),
    onKeyDown: chain(handlers.onKeyDown, theirs.onKeyDown),
    onClick: chain(handlers.onClick, theirs.onClick),
  });
}
