import { ThemeProvider } from '@shopify/restyle';
import {
  act,
  fireEvent,
  type RenderOptions,
  type RenderResult,
  render,
  screen,
  within,
} from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { Platform } from 'react-native';
import { expect, vi } from 'vitest';
import { darkTheme, lightTheme, type Theme } from './theme/theme.js';

type Wrapper = (props: { children: ReactNode }) => ReactElement;

/**
 * One wrapper per theme object, created once and reused, so `rerender` keeps
 * the same wrapper component instead of remounting the tree.
 */
const wrappers = new WeakMap<Theme, Wrapper>();

function wrapperFor(theme: Theme): Wrapper {
  let wrapper = wrappers.get(theme);
  if (!wrapper) {
    wrapper = ({ children }) => <ThemeProvider theme={theme}>{children}</ThemeProvider>;
    wrappers.set(theme, wrapper);
  }
  return wrapper;
}

/** Render a component inside the GHDS Restyle `ThemeProvider` (light by default). */
export function renderWithTheme(
  ui: ReactElement,
  theme: Theme = lightTheme,
  options?: Omit<RenderOptions, 'wrapper'>,
): RenderResult {
  return render(ui, { wrapper: wrapperFor(theme), ...options });
}

/**
 * Render `ui` in the light theme with some spacing keys set to other values.
 * `Theme` types each spacing value as its token literal, so a test that needs
 * a value no token has, to tell a component key from a sys step, uses this.
 */
export function renderWithSpacing(
  ui: ReactElement,
  spacing: Partial<Record<keyof Theme['spacing'], number>>,
): RenderResult {
  const theme = { ...lightTheme, spacing: { ...lightTheme.spacing, ...spacing } };
  const wrapper: Wrapper = ({ children }) => (
    <ThemeProvider theme={theme}>{children}</ThemeProvider>
  );
  return render(ui, { wrapper });
}

/**
 * The computed style of the first element in `root` (itself included) with a
 * left padding. Padding tests look it up this way so they keep passing when a
 * wrapper is added or moved inside the component.
 */
export function paddedStyle(root: HTMLElement): CSSStyleDeclaration {
  const padded = [root, ...root.querySelectorAll<HTMLElement>('*')]
    .map((el) => getComputedStyle(el))
    .find((style) => style.paddingLeft !== '' && style.paddingLeft !== '0px');
  if (!padded) throw new Error('No element inside root has a left padding');
  return padded;
}

/**
 * The overlay react-native-web renders for a shown `Modal`: the outermost
 * element with `aria-modal`, or null when no Modal is shown.
 */
export function modalOverlay(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[aria-modal]');
}

/** The markup of the Modal overlay `ui` shows, rendered on its own and unmounted again. */
export function overlayHtml(ui: ReactElement): string {
  const { unmount } = renderWithTheme(ui);
  const overlay = modalOverlay();
  if (!overlay) {
    throw new Error('no Modal overlay is shown');
  }
  const html = overlay.innerHTML;
  unmount();
  return html;
}

/**
 * Expect the Modal overlay to be a see-through `dialog` named `name`, and the
 * only one. react-native-web gives it the role only while the Modal is active,
 * which with a fade starts only once the fade-in ends. A panel inside it that
 * is a `dialog` too would make two nested dialogs with the same name (GHD-117).
 * The overlay has no fill of its own, so the panel's scrim sets the backdrop.
 */
export function expectNamedOverlay(name: string): void {
  const overlay = modalOverlay();
  expect(overlay).toHaveAttribute('role', 'dialog');
  expect(overlay).toHaveAttribute('aria-label', name);
  expect(screen.getAllByRole('dialog', { name })).toEqual([overlay]);
  expect(getComputedStyle(overlay as HTMLElement).backgroundColor).toBe('rgba(0, 0, 0, 0)');
}

/**
 * Expect a panel scrim to take no focus and to have no role or label on the
 * web, where Escape closes the panel (GHD-117, GHD-119).
 */
export function expectScrimOutOfFocus(scrim: HTMLElement): void {
  expect(scrim).not.toHaveAttribute('tabindex');
  expect(scrim).not.toHaveAttribute('aria-label');
  expect(scrim).not.toHaveAttribute('role', 'button');
}

/**
 * The open panel's Close button for touch screen readers on the web (GHD-120):
 * a button named `name` in the overlay dialog, which does not take the focus
 * as the panel opens, while the focus goes into the dialog.
 */
export async function panelCloseButton(name: string): Promise<HTMLElement> {
  const overlay = modalOverlay();
  if (!overlay) {
    throw new Error('no Modal overlay is shown');
  }
  const close = within(overlay).getByRole('button', { name });
  // Let the focus trap and the close button's opening handoff run.
  await act(async () => {});
  expect(close).not.toHaveFocus();
  // A panel with nothing else to focus takes the focus itself, inside the
  // dialog, not the trap's container around it.
  expect(overlay).toContainElement(document.activeElement as HTMLElement | null);
  return close;
}

/**
 * The focusable brackets react-native-web's Modal focus trap puts before and
 * after the Modal. Tab past the last element focuses the trailing one, and the
 * trap then moves focus back into the Modal.
 */
export function focusBrackets(dialogName: string): { leading: HTMLElement; trailing: HTMLElement } {
  const trap = screen.getByRole('dialog', { name: dialogName }).parentElement;
  const leading = trap?.previousElementSibling;
  const trailing = trap?.nextElementSibling;
  if (!(leading instanceof HTMLElement && trailing instanceof HTMLElement)) {
    throw new Error('focus trap brackets not found');
  }
  return { leading, trailing };
}

/** The box a layout event reports, in pixels. */
export interface LayoutBox {
  width: number;
  height: number;
  x?: number;
  y?: number;
}

type LayoutHandler = (event: { nativeEvent: { layout: Required<LayoutBox> } }) => void;

// react-native-web keeps a View's onLayout handler on its DOM node and calls it
// from a ResizeObserver. The stub in vitest.setup.ts never calls back, so tests
// call the stored handler themselves. The property exists on every View, set
// to undefined when the View has no onLayout.
function layoutHandlerOf(element: Element): LayoutHandler | undefined {
  const handler = (element as Element & { __reactLayoutHandler?: unknown }).__reactLayoutHandler;
  return typeof handler === 'function' ? (handler as LayoutHandler) : undefined;
}

/** Whether react-native-web will report layout for `element`, that is, whether it has `onLayout`. */
export function hasLayoutHandler(element: Element): boolean {
  return layoutHandlerOf(element) !== undefined;
}

function layoutEvent({ width, height, x = 0, y = 0 }: LayoutBox) {
  return { nativeEvent: { layout: { x, y, width, height } } };
}

/** Fire `onLayout` on an element, or on the element with that testID. */
export function fireLayout(target: HTMLElement | string, box: LayoutBox): void {
  const element = typeof target === 'string' ? screen.getByTestId(target) : target;
  const handler = layoutHandlerOf(element);
  if (!handler) {
    throw new Error('fireLayout: the element has no onLayout handler');
  }
  act(() => handler(layoutEvent(box)));
}

/**
 * Fire `onLayout` with the same box on every element in `container` that has
 * a handler, for components whose measured view has no testID.
 */
export function fireLayoutAll(container: HTMLElement, box: LayoutBox): void {
  const handlers = Array.from(container.querySelectorAll('*'))
    .map(layoutHandlerOf)
    .filter((handler) => handler !== undefined);
  if (handlers.length === 0) {
    throw new Error('fireLayoutAll: no element in the container has an onLayout handler');
  }
  act(() => {
    for (const handler of handlers) {
      handler(layoutEvent(box));
    }
  });
}

/** A box in window coordinates, as `measureInWindow` reports it. */
export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Make react-native-web's `measureInWindow` report `rect` for `element`. It
 * reads `getBoundingClientRect`, and jsdom lays nothing out, so without this
 * every element measures as an empty box at 0, 0.
 */
export function stubWindowRect(element: HTMLElement, { x, y, width, height }: WindowRect): void {
  const rect = { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height };
  element.getBoundingClientRect = () => ({ ...rect, toJSON: () => rect }) as DOMRect;
}

/** The floating panel that holds `content`: its nearest absolutely positioned ancestor. */
export function floatingPanelOf(content: HTMLElement): HTMLElement {
  for (let node = content.parentElement; node; node = node.parentElement) {
    if (getComputedStyle(node).position === 'absolute') {
      return node;
    }
  }
  throw new Error('floatingPanelOf: no absolutely positioned ancestor');
}

/** A CSS colour as jsdom reports it in a computed style, for example `#ff0000` as `rgb(255, 0, 0)`. */
export function cssColor(color: string): string {
  const probe = document.createElement('span');
  probe.style.color = color;
  // An unparsable colour reads back as '', which would match an element with no colour.
  if (probe.style.color === '') {
    throw new Error(`cssColor: ${color} is not a CSS colour`);
  }
  return probe.style.color;
}

// Icons draw in a 24×24 viewBox; a sketch outline's viewBox is the measured size.
const ICON_SVG = 'svg[viewBox="0 0 24 24"]';

function strokesIn(root: HTMLElement | string, svgSelector: string): string[] {
  const element = typeof root === 'string' ? screen.getByTestId(root) : root;
  return Array.from(element.querySelectorAll(`${svgSelector} path`))
    .map((path) => path.getAttribute('stroke'))
    .filter((stroke): stroke is string => stroke !== null && stroke !== 'none');
}

/**
 * The stroke colours of the sketch outlines in `root` (an element or a
 * testID): every SVG but the icons. Empty until the outline's view has had a
 * layout, so fire one first.
 */
export function outlineStrokes(root: HTMLElement | string): string[] {
  return strokesIn(root, `svg:not(${ICON_SVG})`);
}

/** The stroke colours of the icons in `root` (an element or a testID). */
export function iconStrokes(root: HTMLElement | string): string[] {
  return strokesIn(root, ICON_SVG);
}

/** Expect a panel's scrim to be filled with `color` at `opacity`, both from the theme. */
export function expectScrimFill(scrim: HTMLElement, color: string, opacity: number): void {
  const style = getComputedStyle(scrim);
  expect(style.backgroundColor).toBe(cssColor(color));
  expect(Number(style.opacity)).toBe(opacity);
}

/** The computed text colour of the element showing `text`. */
export function textColorOf(text: string): string {
  return getComputedStyle(screen.getByText(text)).color;
}

/**
 * Make the components under test take the `os` branch. vitest.setup.ts puts
 * the original value back after each test.
 */
export function setPlatformOS(os: typeof Platform.OS): void {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

/**
 * Long-press `element` as react-native-web's Pressable sees it: a mouse press
 * held past `delayLongPress`, then released.
 */
export function longPress(element: HTMLElement, holdMs = 1000): void {
  vi.useFakeTimers();
  try {
    fireEvent.mouseDown(element, { button: 0 });
    act(() => vi.advanceTimersByTime(holdMs));
    fireEvent.mouseUp(element, { button: 0 });
  } finally {
    vi.useRealTimers();
  }
}

export { darkTheme, lightTheme };
