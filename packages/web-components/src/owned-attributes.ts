/**
 * Attributes a wrapper element writes onto an element it does not own, such as
 * the light-DOM control `gh-form-field` names with `aria-label` (GHD-106).
 *
 * A wrapper must never replace or remove a value the consumer set, but must
 * keep its own values up to date and take them away when the control leaves.
 * The record of who wrote what lives here, keyed by the element, rather than on
 * each wrapper: when a control moves from one wrapper to another, the two
 * wrappers' slot updates can run in either order, and both must see that the
 * value came from a wrapper, not from the consumer.
 */

interface OwnedValue {
  readonly owner: object;
  readonly value: string;
}

const records = new WeakMap<Element, Map<string, OwnedValue>>();

/**
 * Sets `name` on `element` to `value`, or removes it when `value` is empty, on
 * behalf of `owner`. Does nothing while the attribute holds a value no wrapper
 * wrote (the consumer's), unless `force` is set. A value another wrapper wrote
 * is taken over.
 */
export function syncOwnedAttribute(
  owner: object,
  element: Element,
  name: string,
  value: string,
  force = false,
): void {
  let owned = records.get(element);
  if (!owned) {
    owned = new Map();
    records.set(element, owned);
  }
  const current = element.getAttribute(name);
  if (!force && current !== null && owned.get(name)?.value !== current) {
    owned.delete(name);
    return;
  }
  if (value === '') {
    element.removeAttribute(name);
    owned.delete(name);
    return;
  }
  element.setAttribute(name, value);
  owned.set(name, { owner, value });
}

/**
 * Removes every attribute `owner` wrote on `element` that still holds the value
 * it wrote. Call it when the element stops being the owner's control.
 */
export function releaseOwnedAttributes(owner: object, element: Element): void {
  const owned = records.get(element);
  if (!owned) {
    return;
  }
  for (const [name, record] of owned) {
    if (record.owner !== owner) {
      continue;
    }
    if (element.getAttribute(name) === record.value) {
      element.removeAttribute(name);
    }
    owned.delete(name);
  }
}
