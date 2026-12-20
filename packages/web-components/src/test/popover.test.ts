import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it } from 'vitest';
import { GhPopover } from '../components/popover.js';
import { toPx } from '../units.js';
import { cssTextOf, declares } from './css-rules.js';
import { cleanup, controlledBy, mount, pointerDown, settle } from './fixture.js';

function trigger(el: GhPopover): HTMLButtonElement {
  return el.shadowRoot?.querySelector('button[aria-haspopup="dialog"]') as HTMLButtonElement;
}

async function mountOpen(): Promise<GhPopover> {
  const el = await mount(new GhPopover());
  trigger(el).click();
  await el.updateComplete;
  expect(el.open).toBe(true);
  return el;
}

describe('gh-popover', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-popover')).toBe(GhPopover);
  });

  it('renders a collapsed dialog trigger', async () => {
    const el = await mount(new GhPopover());
    el.label = 'Open';
    await el.updateComplete;
    const trigger = el.shadowRoot?.querySelector('.trigger');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens on trigger click and toggles closed', async () => {
    const el = await mount(new GhPopover());
    const trigger = el.shadowRoot?.querySelector('.trigger') as HTMLButtonElement;
    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it('closes on Escape', async () => {
    const el = await mount(new GhPopover());
    (el.shadowRoot?.querySelector('.trigger') as HTMLButtonElement).click();
    await el.updateComplete;
    el.shadowRoot
      ?.querySelector('.panel')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'stays open when Escape cancels a composition, with %o (GHD-134)',
    async (composing) => {
      const el = await mount(new GhPopover());
      (el.shadowRoot?.querySelector('.trigger') as HTMLButtonElement).click();
      await el.updateComplete;
      const field = el.appendChild(document.createElement('input'));
      field.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          composed: true,
          ...composing,
        }),
      );
      await el.updateComplete;
      expect(el.open).toBe(true);
    },
  );

  it('closes on a pointerdown outside and leaves focus where it was', async () => {
    const el = await mountOpen();
    const outside = document.body.appendChild(document.createElement('button'));
    outside.focus();
    pointerDown(outside);
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(outside);
  });

  it('stays open on a pointerdown inside the panel', async () => {
    const el = await mountOpen();
    pointerDown(el.appendChild(document.createElement('input')));
    await el.updateComplete;
    expect(el.open).toBe(true);
  });

  it('hangs the panel below its trigger by the popover offset', async () => {
    const el = await mountOpen();
    await settle(el);
    // jsdom lays the trigger out as an empty box at the origin.
    expect(controlledBy(el, trigger(el)).style.top).toBe(`${toPx(tokens.comp.popover.offset)}px`);
  });

  it('sizes the panel from the --comp-popover-minWidth token', () => {
    const css = cssTextOf(GhPopover.styles);
    expect(declares(css, '.panel', 'min-width', '--comp-popover-minWidth')).toBe(true);
    expect(css).not.toMatch(/min-width:\s*\d/);
  });
});
