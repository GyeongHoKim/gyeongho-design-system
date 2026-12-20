import { html, nothing, type PropertyValues } from 'lit';
import { property, query } from 'lit/decorators.js';
import { SketchyBase } from './sketchy-base.js';
import { uniqueId } from './unique-id.js';

/** What {@link syncModalDialog} did to the dialog. */
export type DialogSync = 'opened' | 'closed' | 'unchanged';

/**
 * Shows `dialog` as a modal or closes it so that it matches `open`. The caller
 * re-measures its sketch on `'opened'`, since a closed dialog has no box.
 */
export function syncModalDialog(dialog: HTMLDialogElement | undefined, open: boolean): DialogSync {
  if (!dialog) {
    return 'unchanged';
  }
  if (open && !dialog.open) {
    try {
      dialog.showModal();
    } catch {
      // jsdom / unsupported environments: fall back to the non-modal open state.
      dialog.setAttribute('open', '');
    }
    return 'opened';
  }
  if (!open && dialog.open) {
    dialog.close();
    return 'closed';
  }
  return 'unchanged';
}

/**
 * Whether a click on a modal `<dialog>` landed on its `::backdrop`.
 *
 * The `<dialog>` element is itself the padded panel, so `target === dialog` is
 * true for clicks in the panel's own padding too. Only a click outside the
 * dialog's box counts.
 */
export function isBackdropClick(dialog: HTMLDialogElement, event: MouseEvent): boolean {
  if (event.target !== dialog) {
    return false;
  }
  const rect = dialog.getBoundingClientRect();
  const inside =
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom;
  return !inside;
}

/**
 * Base for `gh-modal`, `gh-sheet` and `gh-drawer`: a hand-drawn panel on a
 * native modal `<dialog>`, which brings focus trapping, the top layer and
 * Escape for free. The subclass renders the `<dialog>` with {@link onCancel},
 * {@link onDialogClick} and {@link renderTitle}, and styles it.
 */
export abstract class SketchyDialog extends SketchyBase {
  /** Whether the dialog is shown. */
  @property({ type: Boolean, reflect: true }) open = false;
  /** Accessible title, rendered as a heading and wired to `aria-labelledby`. */
  @property({ type: String }) heading = '';
  /**
   * Accessible name for a dialog without a `heading`. A `heading` wins, as it is what people see.
   * Use this, not `aria-label` on the host, which has no role to name (GHD-138).
   */
  @property({ type: String }) label?: string | null;
  /** Close when the backdrop is clicked. */
  @property({ type: Boolean }) closeOnScrimClick = true;

  @query('dialog') private dialogEl?: HTMLDialogElement;

  protected readonly titleId = `${uniqueId(this.localName)}-title`;

  protected override get frame(): HTMLElement {
    return this.dialogEl ?? this;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('open') && syncModalDialog(this.dialogEl, this.open) === 'opened') {
      this.measure();
    }
  }

  private requestClose(): void {
    this.dispatchEvent(new CustomEvent('close', { bubbles: true, composed: true }));
  }

  protected readonly onCancel = (event: Event): void => {
    // Let the consumer own `open`: prevent the native auto-close and ask to close.
    event.preventDefault();
    this.requestClose();
  };

  protected readonly onDialogClick = (event: MouseEvent): void => {
    if (this.closeOnScrimClick && this.dialogEl && isBackdropClick(this.dialogEl, event)) {
      this.requestClose();
    }
  };

  protected renderTitle(): unknown {
    return this.heading ? html`<h2 class="title" id=${this.titleId}>${this.heading}</h2>` : nothing;
  }
}
