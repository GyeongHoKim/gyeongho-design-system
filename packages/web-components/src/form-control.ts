import { state } from 'lit/decorators.js';
import { FORWARDED_ARIA, isForwardedAria } from './forwarded-aria.js';
import { SketchyBase } from './sketchy-base.js';

/** Base for the hand-drawn controls that take part in a form. */
export abstract class FormAssociatedBase extends SketchyBase {
  static formAssociated = true;

  /** Disables interaction and form participation. */
  abstract disabled: boolean;

  /**
   * Whether the browser counts the control as disabled, through its own
   * `disabled` or a disabled `<fieldset>` around it. The callback must not write
   * `disabled`: the browser keeps a control with that attribute disabled, so it
   * would never call back to enable it when the fieldset is enabled.
   */
  @state() protected formDisabled = false;

  protected readonly internals: ElementInternals = this.attachInternals();

  /** The form this control submits with, or `null`. */
  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  /**
   * Whether the control ignores the user. It reads `disabled` as well because the
   * browser calls back only once the attribute is reflected, after this render.
   */
  protected get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }
}

/**
 * Base for the form controls that render the real control in their shadow
 * root. Each subclass binds the host's forwarded ARIA onto that control.
 */
export abstract class FormControlBase extends FormAssociatedBase {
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
