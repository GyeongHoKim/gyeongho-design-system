/**
 * Whether a key belongs to an input method, which composes Korean, Japanese or Chinese
 * text. Enter then confirms the text and Escape cancels it, so a component must not act
 * on them. Do not skip the arrow keys: the last Korean syllable stays in composition
 * until the next key, so the first press would be lost.
 *
 * Safari sends the key that ends a composition after it, with `isComposing` already
 * false. The old `keyCode` 229 still marks that key.
 */
export function isComposing(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229;
}
