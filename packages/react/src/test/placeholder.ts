import { expect } from 'vitest';
import { PLACEHOLDER_COLOR_PROPERTY } from '../lib/placeholder.js';

/** The placeholder colour `field` hands to the shared `::placeholder` rule. */
export function placeholderColorOf(field: HTMLElement): string {
  return field.style.getPropertyValue(PLACEHOLDER_COLOR_PROPERTY);
}

/** Asserts that some `<style>` on the page holds the shared `::placeholder` rule. */
export function expectPlaceholderRuleInstalled(): void {
  const sheets = [...document.querySelectorAll('style')].map((style) => style.textContent ?? '');
  expect(sheets).toContainEqual(
    expect.stringContaining(`::placeholder{color:var(${PLACEHOLDER_COLOR_PROPERTY})`),
  );
}
