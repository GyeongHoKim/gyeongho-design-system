/** A command as the palette search sees it. */
export interface Searchable {
  label: string;
  /** Extra terms the search matches but the palette does not show. */
  keywords?: readonly string[];
}

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

/**
 * Whether a command palette shows `item` for `query`, ignoring case and the
 * spaces around the query. The label and keywords are searched as one string,
 * so "search icon" finds a "Search" command with the keyword "icon". Group
 * headings are not searched; a group shows when one of its commands matches.
 */
export function matchesCommandQuery(item: Searchable, query: string): boolean {
  const text = [item.label, ...(item.keywords ?? [])].join(' ').toLowerCase();
  return text.includes(normalizeQuery(query));
}

/** The options whose label contains `query`, ignoring case and the spaces around it. */
export function filterOptionsByLabel<T extends { label: string }>(
  options: readonly T[],
  query: string,
): T[] {
  const q = normalizeQuery(query);
  return options.filter((option) => option.label.toLowerCase().includes(q));
}
