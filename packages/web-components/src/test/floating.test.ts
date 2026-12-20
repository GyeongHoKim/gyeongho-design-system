import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { anchorMenuPanel, anchorPanel } from '../floating.js';
import { toPx } from '../units.js';
import { cleanup } from './fixture.js';

/** A reference box at the origin. jsdom's viewport has no height, so a taller box would flip the panel. */
function reference(width: number): HTMLElement {
  const element = document.body.appendChild(document.createElement('button'));
  element.getBoundingClientRect = () =>
    ({ x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, width, height: 0 }) as DOMRect;
  return element;
}

const panel = (): HTMLElement => document.body.appendChild(document.createElement('div'));
const positioned = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('anchorPanel', () => {
  afterEach(cleanup);

  it('fixes the panel below the reference by the offset', async () => {
    const target = panel();
    const stop = anchorPanel(reference(120), target, { offset: 6 });
    await positioned();
    stop();
    expect(target.style.position).toBe('fixed');
    expect(target.style.top).toBe('6px');
    expect(target.style.minWidth).toBe('');
  });

  it('makes the panel at least as wide as the reference when asked', async () => {
    const target = panel();
    const stop = anchorPanel(reference(120), target, { offset: 6, matchReferenceWidth: true });
    await positioned();
    stop();
    expect(target.style.minWidth).toBe('120px');
    expect(target.style.maxHeight).not.toBe('');
  });

  it('calls onPositioned once the panel has moved', async () => {
    const target = panel();
    const onPositioned = vi.fn(() => target.style.top);
    const stop = anchorPanel(reference(120), target, { offset: 6, onPositioned });
    await positioned();
    stop();
    // A sketch redrawn from the callback has to see the new box.
    expect(onPositioned).toHaveReturnedWith('6px');
  });

  it('gives a menu panel the menu offset', async () => {
    const target = panel();
    const stop = anchorMenuPanel(reference(120), target);
    await positioned();
    stop();
    expect(target.style.top).toBe(`${toPx(tokens.comp.menu.panel.offset)}px`);
  });
});
