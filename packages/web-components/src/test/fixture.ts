import type { LitElement } from 'lit';
import type { SketchParams, SketchyBase } from '../sketchy-base.js';

/** Append an element to the document body and wait for its first render. */
export async function mount<T extends LitElement>(element: T): Promise<T> {
  document.body.append(element);
  await element.updateComplete;
  return element;
}

/**
 * Return `list[index]`, failing the test with a clear message when it is
 * missing (`noUncheckedIndexedAccess` types every index as possibly undefined).
 */
export function nth<T>(list: ArrayLike<T>, index: number): T {
  const item = list[index];
  if (item === undefined) {
    throw new Error(`expected an item at index ${index}, found ${list.length}`);
  }
  return item;
}

/** Remove every child from the document body between tests. */
export function cleanup(): void {
  document.body.replaceChildren();
}

interface Measurable extends HTMLElement {
  measure(): void;
  updateComplete: Promise<boolean>;
}

/**
 * Force a measured size on a {@link SketchyBase} element (jsdom reports a
 * zero box). Stubs `getBoundingClientRect` on the element's measured frame
 * (which may be an internal sub-region), re-measures, and awaits the render so
 * the sketch `<svg>` paths are present.
 */
export async function setSize(element: Measurable, width: number, height: number): Promise<void> {
  const rect = {
    width,
    height,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
  const frame = (element as unknown as { frame?: HTMLElement }).frame ?? element;
  frame.getBoundingClientRect = () => rect;
  element.measure();
  await element.updateComplete;
}

/**
 * Let pending MutationObserver callbacks run (they are queued as microtasks
 * after the mutating task), then wait for the element's resulting render.
 */
export async function settle(element: LitElement): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await element.updateComplete;
}

/** Wait until no update is pending, including one that `updated()` queued. */
export async function updatesDone(element: LitElement): Promise<void> {
  while (!(await element.updateComplete)) {}
}

/** The `d` of every sketch stroke path in an element's shadow root, in DOM order. */
export function strokePaths(
  element: Element,
  selector = 'svg.sketch path.sketch-stroke',
): string[] {
  const paths = element.shadowRoot?.querySelectorAll(selector) ?? [];
  return Array.from(paths, (path) => path.getAttribute('d') ?? '');
}

/**
 * The options an element draws its sketch with, so a test can redraw the
 * expected outline. `sketchParams` is protected; this is the one place tests
 * call it.
 */
export function sketchParamsOf(element: SketchyBase): SketchParams {
  return (element as unknown as { sketchParams(): SketchParams }).sketchParams();
}

/**
 * Dispatch a keydown the way a real key press arrives: it bubbles out of
 * shadow roots and can be cancelled. Returns the event so a test can check
 * `defaultPrevented`.
 */
export function press(target: EventTarget, key: string, init?: KeyboardEventInit): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

/** The `detail` of each `CustomEvent` a `vi.fn()` listener received, in call order. */
export function eventDetails<T>(listener: { mock: { calls: unknown[][] } }): T[] {
  return listener.mock.calls.map((call) => (call[0] as CustomEvent<T>).detail);
}

/** Dispatch a pointerdown that crosses shadow roots, as a real press does. */
export function pointerDown(target: EventTarget): void {
  target.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
}

/** The element a control names in `aria-controls`, looked up in the host's shadow root. */
export function controlledBy(host: Element, control: Element): HTMLElement {
  const id = control.getAttribute('aria-controls');
  const target = id ? host.shadowRoot?.getElementById(id) : null;
  if (!(target instanceof HTMLElement)) {
    throw new Error(`nothing in the shadow root has the id "${id}"`);
  }
  return target;
}
