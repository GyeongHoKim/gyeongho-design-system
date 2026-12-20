/** The indexes of the items the arrow keys may land on, in order. */
export function enabledIndexes(items: readonly { disabled?: boolean }[]): number[] {
  return items.flatMap((item, i) => (item.disabled ? [] : [i]));
}

/**
 * The index the arrow keys move to from `current`, among `positions` from
 * {@link enabledIndexes}. Moving past either end wraps around. From an index
 * that is not in `positions`, such as a disabled item, forward lands on the
 * first position and backward on the last. Returns -1 when `positions` is empty.
 */
export function nextEnabledIndex(
  positions: readonly number[],
  current: number,
  direction: 1 | -1,
): number {
  const count = positions.length;
  if (count === 0) {
    return -1;
  }
  const at = positions.indexOf(current);
  if (at === -1) {
    return (direction === 1 ? positions[0] : positions[count - 1]) ?? -1;
  }
  return positions[(at + direction + count) % count] ?? -1;
}

/** The characters typed so far in a typeahead search. */
export interface Typeahead {
  /** Adds a key to the search and returns the whole search, lowercased. */
  push(key: string): string;
  /** Clears the search and its timer. */
  reset(): void;
}

/**
 * A typeahead search that clears itself `resetMs` after the last key, so a
 * pause starts a new search the way native listboxes do.
 */
export function createTypeahead(resetMs: number): Typeahead {
  let buffer = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  const reset = (): void => {
    clearTimeout(timer);
    timer = undefined;
    buffer = '';
  };
  return {
    push(key) {
      clearTimeout(timer);
      buffer += key.toLowerCase();
      timer = setTimeout(reset, resetMs);
      return buffer;
    },
    reset,
  };
}

/** The first option whose label starts with `search`, ignoring case. */
export function findTypeaheadMatch<T extends { label: string }>(
  options: readonly T[],
  search: string,
): T | undefined {
  const lowered = search.toLowerCase();
  return options.find((option) => option.label.toLowerCase().startsWith(lowered));
}
