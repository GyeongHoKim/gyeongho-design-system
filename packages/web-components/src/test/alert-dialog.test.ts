import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhAlertDialog } from '../components/alert-dialog.js';
import { cleanup, mount, strokePaths, updatesDone } from './fixture.js';

/** The action button showing `label`. */
function button(el: GhAlertDialog, label: string): HTMLElement {
  const buttons = el.shadowRoot?.querySelectorAll<HTMLElement>('gh-button') ?? [];
  const match = [...buttons].find((candidate) => candidate.textContent?.trim() === label);
  if (!match) {
    throw new Error(`no button labelled "${label}"`);
  }
  return match;
}

async function mountOpen(init: Partial<GhAlertDialog> = {}): Promise<GhAlertDialog> {
  const el = await mount(Object.assign(new GhAlertDialog(), init));
  el.open = true;
  await el.updateComplete;
  return el;
}

describe('gh-alert-dialog', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-alert-dialog')).toBe(GhAlertDialog);
  });

  it('renders an alertdialog with title and description wiring', async () => {
    const el = await mount(new GhAlertDialog());
    el.heading = 'Delete file?';
    el.description = 'This cannot be undone.';
    el.open = true;
    await el.updateComplete;
    const dialog = el.shadowRoot?.querySelector('dialog');
    expect(dialog?.getAttribute('role')).toBe('alertdialog');
    expect(dialog?.getAttribute('aria-labelledby')).toBe(
      el.shadowRoot?.querySelector('.title')?.id,
    );
    expect(dialog?.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('dispatches confirm and cancel from the action buttons', async () => {
    const el = await mountOpen();
    const confirm = vi.fn();
    const cancel = vi.fn();
    el.addEventListener('confirm', confirm);
    el.addEventListener('cancel', cancel);
    button(el, 'Cancel').click();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(confirm).not.toHaveBeenCalled();
    button(el, 'Confirm').click();
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('labels the actions with confirmLabel and cancelLabel', async () => {
    const el = await mountOpen({ confirmLabel: 'Delete', cancelLabel: 'Keep' });
    const confirm = vi.fn();
    const cancel = vi.fn();
    el.addEventListener('confirm', confirm);
    el.addEventListener('cancel', cancel);
    button(el, 'Delete').click();
    button(el, 'Keep').click();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('uses the danger variant for the confirm button', async () => {
    const el = await mountOpen({ variant: 'danger' });
    expect(button(el, 'Confirm').getAttribute('variant')).toBe('danger');
    expect(button(el, 'Cancel').getAttribute('variant')).not.toBe('danger');
  });

  it('cancels (does not confirm) on Escape', async () => {
    const el = await mountOpen();
    const cancel = vi.fn();
    const confirm = vi.fn();
    el.addEventListener('cancel', cancel);
    el.addEventListener('confirm', confirm);
    const evt = new Event('cancel', { cancelable: true });
    el.shadowRoot?.querySelector('dialog')?.dispatchEvent(evt);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(confirm).not.toHaveBeenCalled();
    expect(evt.defaultPrevented).toBe(true);
  });

  it('closes the native dialog when open turns false', async () => {
    const el = await mountOpen();
    const dialog = el.shadowRoot?.querySelector('dialog');
    expect(dialog?.open).toBe(true);
    el.open = false;
    await el.updateComplete;
    expect(dialog?.open).toBe(false);
  });

  it('draws its panel outline once it opens', async () => {
    const el = await mount(new GhAlertDialog());
    const dialog = el.shadowRoot?.querySelector('dialog') as HTMLDialogElement;
    dialog.getBoundingClientRect = () => new DOMRect(0, 0, 320, 200);
    expect(strokePaths(el)).toEqual([]);
    el.open = true;
    await updatesDone(el);
    expect(strokePaths(el).length).toBeGreaterThan(0);
  });
});
