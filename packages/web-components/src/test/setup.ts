import { recordedInternals } from './internals.js';

/**
 * jsdom has no `ResizeObserver` and no `<dialog>` showModal()/close(), and its
 * `ElementInternals` throws on the ARIA setters our components use, so all
 * three are stubbed here. Real form participation is tested in the browser
 * (Storybook interaction tests).
 */

class ResizeObserverStub implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ResizeObserverStub;
}

if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
}
if (typeof HTMLDialogElement.prototype.close !== 'function') {
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
}

interface MutableValidity {
  valid: boolean;
  valueMissing: boolean;
}

/** Minimal `ElementInternals` covering the surface our components use. */
class FakeElementInternals {
  role: string | null = null;
  ariaLabel: string | null = null;
  ariaDisabled: string | null = null;
  readonly states = new Set<string>();

  private readonly validityState: MutableValidity = { valid: true, valueMissing: false };

  constructor(private readonly host: HTMLElement) {}

  get form(): HTMLFormElement | null {
    return this.host.closest('form');
  }

  setFormValue(): void {}

  setValidity(flags: Partial<Record<keyof ValidityState, boolean>>): void {
    this.validityState.valueMissing = flags.valueMissing === true;
    this.validityState.valid = Object.keys(flags).length === 0;
  }

  get validity(): MutableValidity {
    return this.validityState;
  }
}

HTMLElement.prototype.attachInternals = function attachInternals(this: HTMLElement) {
  const internals = new FakeElementInternals(this) as unknown as ElementInternals;
  recordedInternals.set(this, internals);
  return internals;
};
