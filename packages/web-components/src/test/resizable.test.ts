import { afterEach, describe, expect, it } from 'vitest';
import { GhResizableGroup } from '../components/resizable-group.js';
import { GhResizableHandle } from '../components/resizable-handle.js';
import { GhResizablePanel } from '../components/resizable-panel.js';
import { cleanup, mount, press, setSize } from './fixture.js';

/**
 * Mount a group of two panels split by one handle. `panelAttrs` is raw
 * attribute markup for panels A and B, e.g. `'min-size="40"'`.
 */
async function mountGroup(
  props: Partial<GhResizableGroup> = {},
  panelAttrs: [string, string] = ['', ''],
): Promise<GhResizableGroup> {
  const el = new GhResizableGroup();
  el.innerHTML = `
    <gh-resizable-panel ${panelAttrs[0]}>A</gh-resizable-panel>
    <gh-resizable-handle></gh-resizable-handle>
    <gh-resizable-panel ${panelAttrs[1]}>B</gh-resizable-panel>
  `;
  Object.assign(el, props);
  await mount(el);
  await settled(el);
  return el;
}

/** Wait for the group and its handle to render the latest sizes. */
async function settled(el: GhResizableGroup): Promise<void> {
  await el.updateComplete;
  await handle(el).updateComplete;
}

/** Press `key` on the handle and wait for the new sizes to render. */
async function pressOnHandle(el: GhResizableGroup, key: string): Promise<void> {
  press(handle(el), key);
  await settled(el);
}

/** Give the group's layout box a width (jsdom reports zero) so drags map to percentages. */
function stubGroupWidth(el: GhResizableGroup, width: number): void {
  const box = el.shadowRoot?.querySelector('[part="group"]');
  if (!box) {
    throw new Error('missing group box');
  }
  Object.defineProperty(box, 'clientWidth', { value: width, configurable: true });
}

function pointer(type: string, clientX: number): MouseEvent {
  // jsdom has no PointerEvent constructor; the handlers only read clientX/clientY.
  return new MouseEvent(type, { clientX, bubbles: true, composed: true, cancelable: true });
}

function flexBases(el: GhResizableGroup): string[] {
  return panels(el).map((panel) => panel.style.flexBasis);
}

function panels(el: GhResizableGroup): [GhResizablePanel, GhResizablePanel] {
  const [a, b] = el.querySelectorAll<GhResizablePanel>('gh-resizable-panel');
  if (!a || !b) {
    throw new Error('missing panels');
  }
  return [a, b];
}

function handle(el: GhResizableGroup): GhResizableHandle {
  const found = el.querySelector<GhResizableHandle>('gh-resizable-handle');
  if (!found) {
    throw new Error('missing handle');
  }
  return found;
}

describe('gh-resizable', () => {
  afterEach(() => {
    cleanup();
    document.body.style.userSelect = '';
  });

  it('registers the group, panel and handle elements', () => {
    expect(customElements.get('gh-resizable-group')).toBe(GhResizableGroup);
    expect(customElements.get('gh-resizable-panel')).toBe(GhResizablePanel);
    expect(customElements.get('gh-resizable-handle')).toBe(GhResizableHandle);
  });

  it('lays panels out with equal flex-basis percentages', async () => {
    const el = await mountGroup();
    const [a, b] = panels(el);
    expect(a.style.flexBasis).toBe('50%');
    expect(b.style.flexBasis).toBe('50%');
  });

  it('honours defaultSize, normalised to 100%', async () => {
    const el = await mountGroup({}, ['default-size="3"', 'default-size="7"']);
    expect(flexBases(el)).toEqual(['30%', '70%']);
    expect(handle(el).getAttribute('aria-valuenow')).toBe('30');
  });

  it('exposes the handle as a focusable separator with live aria values', async () => {
    const el = await mountGroup();
    const h = handle(el);
    expect(h.getAttribute('role')).toBe('separator');
    expect(h.getAttribute('tabindex')).toBe('0');
    // A horizontal group's divider is a vertical separator.
    expect(h.getAttribute('aria-orientation')).toBe('vertical');
    expect(h.getAttribute('aria-valuemin')).toBe('0');
    expect(h.getAttribute('aria-valuemax')).toBe('100');
    expect(h.getAttribute('aria-valuenow')).toBe('50');
  });

  it('names the handle from label, and takes the name away with it (GHD-107)', async () => {
    const el = await mountGroup();
    const h = handle(el);
    expect(h.hasAttribute('aria-label')).toBe(false);
    h.setAttribute('label', 'Resize sidebar');
    await h.updateComplete;
    expect(h.getAttribute('aria-label')).toBe('Resize sidebar');
    h.removeAttribute('label');
    await h.updateComplete;
    expect(h.hasAttribute('aria-label')).toBe(false);
  });

  it('keeps an aria-label set on the handle over label (GHD-107)', async () => {
    const el = await mountGroup();
    const h = handle(el);
    h.setAttribute('aria-label', 'From aria-label');
    h.setAttribute('label', 'From label');
    await h.updateComplete;
    expect(h.getAttribute('aria-label')).toBe('From aria-label');
  });

  it('resizes the neighbouring pair on arrow-key press, keeping their sum constant', async () => {
    const el = await mountGroup();
    await pressOnHandle(el, 'ArrowRight');
    expect(flexBases(el)).toEqual(['55%', '45%']);
    expect(handle(el).getAttribute('aria-valuenow')).toBe('55');
    await pressOnHandle(el, 'ArrowLeft');
    await pressOnHandle(el, 'ArrowLeft');
    expect(flexBases(el)).toEqual(['45%', '55%']);
    expect(handle(el).getAttribute('aria-valuenow')).toBe('45');
  });

  it('resizes with ArrowDown and ArrowUp in a vertical group', async () => {
    const el = await mountGroup({ direction: 'vertical' });
    await pressOnHandle(el, 'ArrowRight');
    expect(handle(el).getAttribute('aria-valuenow')).toBe('50');
    await pressOnHandle(el, 'ArrowDown');
    expect(handle(el).getAttribute('aria-valuenow')).toBe('55');
    await pressOnHandle(el, 'ArrowUp');
    expect(handle(el).getAttribute('aria-valuenow')).toBe('50');
  });

  it('clamps a resize to the panel minSize/maxSize bounds', async () => {
    const bounds = 'min-size="40" max-size="60"';
    const el = await mountGroup({}, [bounds, bounds]);
    // Three +5 steps would reach 65% without clamping; maxSize caps A at 60%.
    for (let i = 0; i < 3; i++) {
      await pressOnHandle(el, 'ArrowRight');
    }
    expect(flexBases(el)).toEqual(['60%', '40%']);
    expect(handle(el).getAttribute('aria-valuenow')).toBe('60');
  });

  it('resizes by dragging the handle, and stops when the pointer is released', async () => {
    const el = await mountGroup();
    stubGroupWidth(el, 400);
    handle(el).dispatchEvent(pointer('pointerdown', 200));
    // Text selection would follow the drag across the panels.
    expect(document.body.style.userSelect).toBe('none');

    window.dispatchEvent(pointer('pointermove', 240));
    await settled(el);
    expect(flexBases(el)).toEqual(['60%', '40%']);
    expect(handle(el).getAttribute('aria-valuenow')).toBe('60');

    window.dispatchEvent(pointer('pointerup', 240));
    expect(document.body.style.userSelect).toBe('');
    window.dispatchEvent(pointer('pointermove', 300));
    await settled(el);
    expect(flexBases(el)).toEqual(['60%', '40%']);
  });

  it('ends the drag when the browser cancels the pointer', async () => {
    document.body.style.userSelect = 'text';
    const el = await mountGroup();
    stubGroupWidth(el, 400);
    handle(el).dispatchEvent(pointer('pointerdown', 200));

    window.dispatchEvent(pointer('pointercancel', 200));
    expect(document.body.style.userSelect).toBe('text');
    window.dispatchEvent(pointer('pointermove', 300));
    await settled(el);
    expect(flexBases(el)).toEqual(['50%', '50%']);
  });

  it('gives the page back its text selection after a second press during a drag', async () => {
    document.body.style.userSelect = 'text';
    const el = await mountGroup();
    stubGroupWidth(el, 400);
    handle(el).dispatchEvent(pointer('pointerdown', 200));
    handle(el).dispatchEvent(pointer('pointerdown', 200));

    window.dispatchEvent(pointer('pointerup', 200));
    expect(document.body.style.userSelect).toBe('text');
  });

  it('gives the page back its text selection after drags in two groups overlap', async () => {
    document.body.style.userSelect = 'text';
    const first = await mountGroup();
    const second = await mountGroup();
    stubGroupWidth(first, 400);
    stubGroupWidth(second, 400);
    handle(first).dispatchEvent(pointer('pointerdown', 200));
    handle(second).dispatchEvent(pointer('pointerdown', 200));

    window.dispatchEvent(pointer('pointerup', 200));
    expect(document.body.style.userSelect).toBe('text');
  });

  it('ends the drag when the group is removed mid-drag', async () => {
    const el = await mountGroup();
    stubGroupWidth(el, 400);
    handle(el).dispatchEvent(pointer('pointerdown', 200));

    el.remove();
    expect(document.body.style.userSelect).toBe('');
    window.dispatchEvent(pointer('pointermove', 300));
    await settled(el);
    expect(flexBases(el)).toEqual(['50%', '50%']);
  });

  it('draws the sketch divider line once measured', async () => {
    const el = await mountGroup();
    const h = handle(el);
    await setSize(h, 8, 200);
    expect(h.shadowRoot?.querySelectorAll('path.sketch-stroke').length ?? 0).toBeGreaterThan(0);
  });

  it('reflects a vertical direction and reorients the divider', async () => {
    const el = await mountGroup({ direction: 'vertical' });
    await el.updateComplete;
    expect(el.getAttribute('direction')).toBe('vertical');
    expect(handle(el).getAttribute('aria-orientation')).toBe('horizontal');
  });
});
