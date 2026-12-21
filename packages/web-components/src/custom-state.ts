/** Turn a `:state(name)` custom state on or off. */
export function setCustomState(internals: ElementInternals, name: string, on: boolean): void {
  // `states` is missing in some engines, jsdom included.
  internals.states?.delete(name);
  if (on) {
    internals.states?.add(name);
  }
}
