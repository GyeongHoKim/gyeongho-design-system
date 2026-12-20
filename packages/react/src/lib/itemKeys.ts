/**
 * React keys for a list whose natural key can repeat, such as two `#`
 * placeholder links or two menus with the same label. The first use of a key
 * keeps it as is and each repeat gets a counter, so a unique item's key does
 * not depend on its position.
 */
export function itemKeys<T>(items: readonly T[], keyOf: (item: T) => string): string[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = keyOf(item);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}\u0000${count}`;
  });
}

/**
 * Key extractor for links. One page listed under two labels shares an `href`,
 * so the label goes into the key too and the counter is left for exact repeats.
 */
export const linkKey = ({ href, label }: { href: string; label: string }): string =>
  `${href}\u0000${label}`;
