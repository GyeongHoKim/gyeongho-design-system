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
 * The overlay react-native-web renders for a shown `Modal`: the outermost
 * element with `aria-modal`, or null when no Modal is shown.
 */
export function modalOverlay(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[aria-modal]');
}

/**
 * Expect the Modal overlay to be a `dialog` named `name`, and the only one.
 * react-native-web gives it the role only while the Modal is active, which with
 * a fade starts only once the fade-in ends. A panel inside it that is a
 * `dialog` too would make two nested dialogs with the same name (GHD-117).
 */
export function expectNamedOverlay(name: string): void {
  const overlay = modalOverlay();
  expect(overlay).toHaveAttribute('role', 'dialog');
  expect(overlay).toHaveAttribute('aria-label', name);
  expect(screen.getAllByRole('dialog', { name })).toEqual([overlay]);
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
