import type { LitElement } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhDrawer } from '../components/drawer.js';
import { GhModal } from '../components/modal.js';
import { GhSheet } from '../components/sheet.js';
import { cleanup, mount, strokePaths, updatesDone } from './fixture.js';

// gh-modal, gh-sheet and gh-drawer share the open, close and naming behaviour
// of one native <dialog>; their own files test only what sets them apart.

interface DialogHost extends LitElement {
  open: boolean;
  heading: string;
  closeOnScrimClick: boolean;
}

const hosts: [string, () => DialogHost][] = [
  ['gh-modal', () => new GhModal()],
  ['gh-sheet', () => new GhSheet()],
  ['gh-drawer', () => new GhDrawer()],
];

function dialogOf(el: DialogHost): HTMLDialogElement {
  return el.shadowRoot?.querySelector('dialog') as HTMLDialogElement;
}

/** Give the closed dialog the box it gets once shown; jsdom lays nothing out. */
function sizeDialog(el: DialogHost, width: number, height: number): void {
  dialogOf(el).getBoundingClientRect = () => new DOMRect(0, 0, width, height);
}

/** A click at a viewport point. jsdom gives the dialog a 0×0 box at the origin. */
function clickAt(target: Element, x: number, y: number): void {
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
}

describe.each(hosts)('%s dialog', (_tag, create) => {
  afterEach(cleanup);

  async function mountOpen(init: Partial<DialogHost> = {}): Promise<{
    el: DialogHost;
    onClose: ReturnType<typeof vi.fn>;
  }> {
    const el = await mount(Object.assign(create(), init));
    el.open = true;
    await el.updateComplete;
    const onClose = vi.fn();
    el.addEventListener('close', onClose);
    return { el, onClose };
  }

  it('opens and closes the native dialog with `open`', async () => {
    const { el } = await mountOpen();
    expect(dialogOf(el).open).toBe(true);
    el.open = false;
    await el.updateComplete;
    expect(dialogOf(el).open).toBe(false);
  });

  it('draws its panel outline once it opens', async () => {
    const el = await mount(create());
    sizeDialog(el, 320, 200);
    expect(strokePaths(el)).toEqual([]);
    el.open = true;
    await updatesDone(el);
    expect(strokePaths(el).length).toBeGreaterThan(0);
  });

  it('turns Escape into a close request and leaves `open` to the consumer', async () => {
    const { el, onClose } = await mountOpen();
    const cancel = new Event('cancel', { cancelable: true });
    dialogOf(el).dispatchEvent(cancel);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(cancel.defaultPrevented).toBe(true);
    expect(el.open).toBe(true);
  });

  it('requests close on a click outside the dialog box', async () => {
    const { el, onClose } = await mountOpen();
    clickAt(dialogOf(el), 10, 10);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ignores a click inside the dialog box', async () => {
    const { el, onClose } = await mountOpen();
    clickAt(dialogOf(el), 0, 0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('ignores a click on its content, wherever it lands', async () => {
    const content = document.createElement('button');
    const { el, onClose } = await mountOpen();
    el.append(content);
    clickAt(content, 10, 10);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('never closes on a backdrop click when closeOnScrimClick is false', async () => {
    const { el, onClose } = await mountOpen({ closeOnScrimClick: false });
    clickAt(dialogOf(el), 10, 10);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('names the dialog after label only without a heading (GHD-138)', async () => {
    const el = await mount(create());
    const dialog = dialogOf(el);
    expect(dialog.hasAttribute('aria-label')).toBe(false);

    el.setAttribute('label', 'Quick actions');
    await el.updateComplete;
    expect(dialog.getAttribute('aria-label')).toBe('Quick actions');

    el.heading = 'Settings';
    await el.updateComplete;
    expect(dialog.hasAttribute('aria-label')).toBe(false);
    const title = el.shadowRoot?.getElementById(dialog.getAttribute('aria-labelledby') ?? '');
    expect(title?.textContent).toBe('Settings');
  });
});
