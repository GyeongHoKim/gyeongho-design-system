/**
 * Visual-regression captures need the same "today" on every run (GHD-105).
 * Calendar and DatePicker read the current date with `new Date()`, and stories
 * pass `new Date()` as a value, so without this the visible month, the
 * selection and the today highlight change from day to day.
 *
 * `pinClock` swaps the global `Date` for one whose clock starts at `start`.
 * Time still moves forward from there, so timers and animations that measure
 * elapsed time keep working. Dates built from explicit values are unchanged.
 * Returns a function that puts the real `Date` back.
 */
export function pinClock(start: Date): () => void {
  const RealDate = globalThis.Date;
  const offset = start.getTime() - RealDate.now();
  const now = (): number => RealDate.now() + offset;

  globalThis.Date = new Proxy(RealDate, {
    construct(target, args, newTarget) {
      return Reflect.construct(target, args.length === 0 ? [now()] : args, newTarget);
    },
    // `Date()` called without `new` returns the current time as a string.
    apply() {
      return new RealDate(now()).toString();
    },
    get(target, property, receiver) {
      return property === 'now' ? now : Reflect.get(target, property, receiver);
    },
  });

  return () => {
    globalThis.Date = RealDate;
  };
}
