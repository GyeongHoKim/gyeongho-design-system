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
  /** The consumer's value a forced write replaced; `null` when there was none. */
  readonly original: string | null;
}

/** Takes a wrapper's value away, putting back the consumer's if one was replaced. */
function restore(element: Element, name: string, original: string | null): void {
  if (original === null) {
    element.removeAttribute(name);
  } else {
    element.setAttribute(name, original);
  }
}

const records = new WeakMap<Element, Map<string, OwnedValue>>();

/**
 * Sets `name` on `element` to `value`, or takes the wrapper's value away when
 * `value` is empty (or `null`/`undefined`), on behalf of `owner`. Does nothing while the attribute
 * holds a value no wrapper wrote (the consumer's), unless `force` is set; a
 * forced write remembers that value and puts it back later. A value another
 * wrapper wrote is taken over.
 */
export function syncOwnedAttribute(
  owner: object,
  element: Element,
  name: string,
  value: string | null | undefined,
  force = false,
): void {
  let owned = records.get(element);
  if (!owned) {
    owned = new Map();
    records.set(element, owned);
  }
  const current = element.getAttribute(name);
  const record = owned.get(name);
  const isConsumers = current !== null && record?.value !== current;
  if (!force && isConsumers) {
    owned.delete(name);
    return;
  }
  const original = isConsumers ? current : current === null ? null : (record?.original ?? null);
  // A Lit string property is `null` once its attribute is removed; treat it as
  // no value rather than writing the text "null".
  if (value === null || value === undefined || value === '') {
    restore(element, name, original);
    owned.delete(name);
    return;
  }
  element.setAttribute(name, value);
  owned.set(name, { owner, value, original });
}

/**
 * Takes back every attribute `owner` wrote on `element` that still holds the
 * value it wrote, restoring a consumer value a forced write replaced. Call it when the element stops being the owner's control.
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
      restore(element, name, record.original);
    }
    owned.delete(name);
  }
}
