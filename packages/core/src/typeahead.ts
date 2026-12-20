/** The characters typed so far in a typeahead search. */
export interface Typeahead {
  /** Adds a key to the search and returns the whole search so far, in lower case. */
  push(key: string): string;
  /** Clears the search and its timer now. */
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

/**
 * The first option whose label starts with `search`, ignoring case. An empty
 * search finds nothing, so an option with an empty label never matches; that
 * is how a list leaves out options it has no text for.
 */
export function findTypeaheadMatch<T extends { label: string }>(
  options: readonly T[],
  search: string,
): T | undefined {
  if (search === '') {
    return undefined;
  }
  const lowered = search.toLowerCase();
  return options.find((option) => option.label.toLowerCase().startsWith(lowered));
}
