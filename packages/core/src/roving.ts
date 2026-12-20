/** The indexes of the items the arrow keys may land on, in order. */
export function enabledIndexes(items: readonly { disabled?: boolean }[]): number[] {
  return items.flatMap((item, index) => (item.disabled ? [] : [index]));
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
 * What {@link stepWrapped} does when `current` is not in the list, such as a
 * disabled item or no active item at all:
 * - `stay`: returns `undefined`, so the caller does not move.
 * - `fromStart`: steps from the first enabled item.
 * - `fromMinusOne`: steps from just before the first item, so a step forward
 *   lands on the first item and a step back on the second to last.
 * - `fromEnds`: a step forward lands on the first item and a step back on the
 *   last.
 */
export type NotFound = 'stay' | 'fromStart' | 'fromMinusOne' | 'fromEnds';

/**
 * The enabled index one step from `current` among `list` from
 * {@link enabledIndexes}, wrapping at both ends. `undefined` when nothing is
 * enabled.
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
    switch (notFound) {
      case 'stay':
        return undefined;
      case 'fromEnds':
        return direction === 1 ? list[0] : list[count - 1];
      case 'fromStart':
        position = 0;
        break;
      case 'fromMinusOne':
        position = -1;
        break;
    }
  }
  return list[(((position + direction) % count) + count) % count];
}
