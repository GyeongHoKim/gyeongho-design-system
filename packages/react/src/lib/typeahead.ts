export interface Typeahead {
  /** Adds a key to the search and returns the whole search so far, in lower case. */
  push(key: string): string;
  /** Clears the search now. */
  reset(): void;
}

/** Collects the keys typed in a list. The search starts again after `resetMs` without a key. */
export function createTypeahead(resetMs: number): Typeahead {
  let buffer = '';
  let timer: ReturnType<typeof setTimeout> | undefined;

  const reset = () => {
    clearTimeout(timer);
    timer = undefined;
    buffer = '';
  };

  return {
    push(key) {
      buffer += key.toLowerCase();
      clearTimeout(timer);
      timer = setTimeout(reset, resetMs);
      return buffer;
    },
    reset,
  };
}

/**
 * The first option whose label starts with `buffer`, ignoring case. An option with an
 * empty label never matches, which is how a list leaves out options it has no text for.
 */
export function findTypeaheadMatch<T extends { label: string }>(
  options: readonly T[],
  buffer: string,
): T | undefined {
  if (buffer === '') {
    return undefined;
  }
  const search = buffer.toLowerCase();
  return options.find((option) => option.label.toLowerCase().startsWith(search));
}
