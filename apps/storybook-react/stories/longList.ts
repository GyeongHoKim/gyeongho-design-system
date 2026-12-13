import { expect, waitFor } from 'storybook/test';

/**
 * Enough options to overflow the window, for the stories that check scrolling.
 *
 * Those stories are all named `LongList`, and `vrt:capture` leaves them out: storycap
 * takes its screenshot as soon as the page rests for about 50ms, which a busy CI
 * machine does between any two of their many steps, so the image differs from run to run.
 */
export const LONG_OPTIONS = Array.from({ length: 60 }, (_, i) => ({
  value: `option-${i + 1}`,
  label: `Option ${i + 1}`,
}));

/**
 * Checks that the option the control points to is wholly inside the visible part
 * of its list and the window, and that the page itself did not scroll (GHD-131).
 */
export async function expectActiveOptionInView(control: HTMLElement, label: string) {
  await waitFor(() => {
    const option = document.getElementById(control.getAttribute('aria-activedescendant') ?? '');
    // Not `toHaveTextContent`: "Option 1" would also match "Option 10".
    expect(option?.textContent?.trim()).toBe(label);
    expectInList(option as HTMLElement);
  });
  await expect(window.scrollY).toBe(0);
}

/** Checks that `option` is wholly inside the visible part of its list and the window. */
export function expectInList(option: HTMLElement) {
  const list = option.closest('[role="listbox"]') as HTMLElement;
  const row = option.getBoundingClientRect();
  const box = list.getBoundingClientRect();
  expect(row.height).toBeGreaterThan(0);
  expect(row.top).toBeGreaterThanOrEqual(box.top);
  expect(row.bottom).toBeLessThanOrEqual(Math.min(box.bottom, window.innerHeight));
}
