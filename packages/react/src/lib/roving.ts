/** The indexes of the items that the arrow keys can move to. */
export function enabledIndexes(items: readonly { disabled?: boolean }[]): number[] {
  const indexes: number[] = [];
  items.forEach((item, index) => {
    if (!item.disabled) {
      indexes.push(index);
    }
  });
  return indexes;
}

/** The first enabled index, or 0 when every item is disabled. */
export function firstEnabled(list: readonly number[]): number {
  return list[0] ?? 0;
}

/** The last enabled index, or 0 when every item is disabled. */
export function lastEnabled(list: readonly number[]): number {
  return list[list.length - 1] ?? 0;
}

/**
 * What {@link stepWrapped} does when `current` is not in the list:
 * - `stay`: returns `undefined`, so the caller does not move.
 * - `fromStart`: steps from the first enabled item.
 * - `fromMinusOne`: steps from just before the first item, so a step forward lands on the
 *   first item and a step back on the second to last.
 */
export type NotFound = 'stay' | 'fromStart' | 'fromMinusOne';

/**
 * The enabled index one step from `current`, wrapping at both ends. `undefined` when
 * nothing is enabled.
 */
export function stepWrapped(
  list: readonly number[],
  current: number,
  direction: 1 | -1,
  notFound: NotFound,
): number | undefined {
  const count = list.length;
  if (count === 0) {
    return undefined;
  }
  let position = list.indexOf(current);
  if (position === -1) {
    if (notFound === 'stay') {
      return undefined;
    }
    position = notFound === 'fromStart' ? 0 : -1;
  }
  return list[(((position + direction) % count) + count) % count];
}
