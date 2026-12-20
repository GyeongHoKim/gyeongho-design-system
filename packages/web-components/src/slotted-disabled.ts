import type { LitElement, ReactiveController, ReactiveElement } from 'lit';

type DisablingHost = LitElement & { disabled: boolean };

/**
 * Disables the elements matching `selector` in the host's default slot while
 * the host is `disabled`. A `<fieldset disabled>` in the shadow root cannot do
 * this, because fieldset disabling follows the DOM tree and a slotted element
 * is a child of the host.
 *
 * The host writes its tag name as the `disabled` value, so enabling it removes
 * only a `disabled` it wrote and keeps the consumer's. The mark is in the DOM
 * rather than in a record on the side, so it survives `cloneNode` and serialized
 * markup. A consumer write that leaves the attribute unchanged, such as Lit's
 * `?disabled` on an element the host already disabled, goes unnoticed.
 */
export class SlottedDisabledController implements ReactiveController {
  /** The elements last synced; released when they leave the slot. */
  private controls: Element[] = [];
  /** Watches those elements for a `disabled` the consumer sets or removes. */
  private observer: MutationObserver | null = null;
  private syncedDisabled: boolean | null = null;
  /** Slotted elements whose first update a later sync waits for. */
  private readonly waiting = new WeakSet<Element>();

  constructor(
    private readonly host: DisablingHost,
    private readonly selector: string,
  ) {
    host.addController(this);
  }

  hostConnected(): void {
    // Never removed: a control moved out of a detached host must still get its
    // `disabled` back. Adding the same listener again on reconnect is a no-op.
    this.host.renderRoot.addEventListener('slotchange', this.sync);
    // The slotted elements may have changed while the host was detached.
    if (this.host.hasUpdated) {
      this.sync();
    }
  }

  hostUpdated(): void {
    if (this.host.disabled !== this.syncedDisabled) {
      this.sync();
    }
  }

  private readonly sync = (): void => {
    const { disabled } = this.host;
    const mark = this.host.localName;
    const slot = this.host.renderRoot.querySelector<HTMLSlotElement>('slot:not([name])');
    const controls: Element[] = [];
    for (const element of slot?.assignedElements({ flatten: true }) ?? []) {
      if (!element.matches(this.selector)) {
        continue;
      }
      const rendered = firstUpdate(element);
      if (rendered === null) {
        controls.push(element);
      } else if (!this.waiting.has(element)) {
        this.waiting.add(element);
        void rendered.then(() => {
          this.waiting.delete(element);
          this.sync();
        });
      }
    }
    this.observer ??= new MutationObserver(this.sync);
    this.observer.disconnect();
    for (const control of this.controls) {
      if (!controls.includes(control)) {
        syncDisabled(control, false, mark);
      }
    }
    this.controls = controls;
    this.syncedDisabled = disabled;
    for (const control of controls) {
      syncDisabled(control, disabled, mark);
      // Observed only after the write, so the write does not call this method again.
      this.observer.observe(control, { attributeFilter: ['disabled'] });
    }
  };
}

/**
 * Resolves once `element` has rendered for the first time, or returns `null` if
 * it already has. A Lit element reflects `disabled` in its first update, which
 * would overwrite the mark with an empty string, so the host writes after it.
 */
function firstUpdate(element: Element): Promise<unknown> | null {
  const name = element.localName;
  if (name.includes('-') && customElements.get(name) === undefined) {
    return customElements.whenDefined(name).then(() => firstUpdate(element));
  }
  const lit = element as Partial<ReactiveElement>;
  return lit.hasUpdated === false ? (lit.updateComplete ?? null) : null;
}

/** Disables `element` with `mark`, or removes a `disabled` only if it carries `mark`. */
function syncDisabled(element: Element, disabled: boolean, mark: string): void {
  const current = element.getAttribute('disabled');
  if (disabled && current === null) {
    element.setAttribute('disabled', mark);
  } else if (!disabled && current === mark) {
    element.removeAttribute('disabled');
  }
}
