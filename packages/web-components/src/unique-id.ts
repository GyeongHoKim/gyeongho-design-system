let next = 0;

/**
 * An id for a new element instance, such as `gh-input-3`. One counter serves
 * every component, so ids stay unique across components and repeat in the
 * same order on every run.
 */
export function uniqueId(prefix: string): string {
  next += 1;
  return `${prefix}-${next}`;
}
