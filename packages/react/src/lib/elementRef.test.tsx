import { createRef, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { elementRef } from './elementRef.js';

/**
 * Builds an element shaped like React 18's development build: the ref lives on
 * the element, and `props.ref` is a getter that logs an error when read.
 */
function react18Element(ref: unknown, onRefPropRead: () => void): ReactElement {
  const props = {};
  const warnAboutAccessingRef = () => {
    onRefPropRead();
    return undefined;
  };
  Object.assign(warnAboutAccessingRef, { isReactWarning: true });
  Object.defineProperty(props, 'ref', { get: warnAboutAccessingRef, configurable: true });
  return {
    $$typeof: Symbol.for('react.transitional.element'),
    type: 'button',
    key: null,
    ref,
    props,
  } as unknown as ReactElement;
}

describe('elementRef', () => {
  it('returns the ref passed in props (React 19)', () => {
    const ref = createRef<HTMLButtonElement>();
    expect(elementRef(<button type="button" ref={ref} />)).toBe(ref);
  });

  it("reads React 18's element ref without touching the warning getter on props", () => {
    const ref = createRef<HTMLButtonElement>();
    const onRefPropRead = vi.fn();
    expect(elementRef(react18Element(ref, onRefPropRead))).toBe(ref);
    expect(onRefPropRead).not.toHaveBeenCalled();
  });

  it('returns nothing for a node that is not an element', () => {
    expect(elementRef('text')).toBeUndefined();
  });
});
