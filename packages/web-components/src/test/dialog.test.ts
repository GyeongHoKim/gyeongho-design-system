import { afterEach, describe, expect, it } from 'vitest';
import { isBackdropClick, syncModalDialog } from '../dialog.js';
import { cleanup } from './fixture.js';

function connectedDialog(): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  document.body.append(dialog);
  return dialog;
}

describe('syncModalDialog', () => {
  afterEach(cleanup);

  it('opens a closed dialog and closes an open one', () => {
    const dialog = connectedDialog();
    expect(syncModalDialog(dialog, true)).toBe('opened');
    expect(dialog.open).toBe(true);
    expect(syncModalDialog(dialog, false)).toBe('closed');
    expect(dialog.open).toBe(false);
  });

  it('leaves a dialog that already matches alone', () => {
    const dialog = connectedDialog();
    expect(syncModalDialog(dialog, false)).toBe('unchanged');
    syncModalDialog(dialog, true);
    expect(syncModalDialog(dialog, true)).toBe('unchanged');
    expect(syncModalDialog(undefined, true)).toBe('unchanged');
  });

  it('still opens the dialog when showModal throws', () => {
    const dialog = connectedDialog();
    dialog.showModal = () => {
      throw new DOMException('not supported', 'InvalidStateError');
    };
    expect(syncModalDialog(dialog, true)).toBe('opened');
    expect(dialog.open).toBe(true);
  });
});

describe('isBackdropClick', () => {
  afterEach(cleanup);

  function clickAt(target: Element, x: number, y: number): MouseEvent {
    const event = new MouseEvent('click', { bubbles: true, clientX: x, clientY: y });
    target.dispatchEvent(event);
    return event;
  }

  it('counts only a click on the dialog outside its box', () => {
    const dialog = connectedDialog();
    dialog.getBoundingClientRect = () => new DOMRect(100, 100, 200, 150);
    const content = document.createElement('p');
    dialog.append(content);

    expect(isBackdropClick(dialog, clickAt(dialog, 50, 50))).toBe(true);
    expect(isBackdropClick(dialog, clickAt(dialog, 150, 150))).toBe(false);
    expect(isBackdropClick(dialog, clickAt(content, 50, 50))).toBe(false);
  });
});
