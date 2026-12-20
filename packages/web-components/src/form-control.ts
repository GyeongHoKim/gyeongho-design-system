import { FORWARDED_ARIA, isForwardedAria } from './forwarded-aria.js';
import { SketchyBase } from './sketchy-base.js';

/**
 * Base for the hand-drawn form controls that render the real control in their
 * shadow root. Each subclass binds the host's forwarded ARIA onto that control.
 */
export abstract class FormControlBase extends SketchyBase {
  static formAssociated = true;

  /** Disables interaction and form participation. */
  abstract disabled: boolean;

  protected readonly internals: ElementInternals = this.attachInternals();

  /** The form this control submits with, or `null`. */
  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  /** Re-render when forwarded host ARIA changes (see {@link FORWARDED_ARIA}). */
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit finalizes on the subclass; only `super` keeps its reactive attributes.
    return [...super.observedAttributes, ...FORWARDED_ARIA];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (isForwardedAria(name) && old !== value) {
      this.requestUpdate();
    }
  }
}
