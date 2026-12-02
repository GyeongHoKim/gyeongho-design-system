import { css, html, LitElement, nothing, type PropertyValues } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';

let formFieldIdCounter = 0;

/**
 * `<gh-form-field>` — composes a Label + HelperText + ErrorText around a
 * single slotted control, auto-wiring `id`/`aria-label`/`aria-description`/
 * `aria-invalid` onto it.
 *
 * The label and the helper/error text live in this element's shadow root,
 * while the control is a light-DOM child — a different tree scope. ID
 * references (`<label for>`, `aria-labelledby`, `aria-describedby`) never cross
 * that boundary, and reflected element references may not point into a
 * descendant shadow root either, so an id-based association resolves to
 * nothing (GHD-106). Instead, this element sets the *text* on its light-DOM
 * child directly: the label becomes the control's `aria-label` and the
 * helper/error text its `aria-description`. The visible label is hidden from
 * the accessibility tree so it is not announced twice, and clicking it focuses
 * the control as `<label for>` would. The error keeps `role="alert"` so it is
 * announced when it appears. A consumer's own `aria-label`, `aria-description`
 * or `aria-describedby` is never replaced. A consumer `aria-describedby` takes
 * precedence over `aria-description` in the accessible-description computation,
 * so the helper/error text is not announced on a control that has one; include
 * that text in the referenced description instead. Everything re-syncs whenever
 * `for`/`label`/`helperText`/`error` change or the slotted content changes:
 *
 * ```html
 * <gh-form-field for="email" label="Email" error="Required">
 *   <input id="email" />
 * </gh-form-field>
 * ```
 */
@customElement('gh-form-field')
export class GhFormField extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--sys-spacing-xs);
      font-family: var(--sys-typography-body-fontFamily);
    }

    label {
      color: var(--sys-color-text-primary);
      font-family: var(--sys-typography-label-fontFamily);
      font-size: var(--sys-typography-label-fontSize);
      font-weight: var(--sys-typography-label-fontWeight);
      line-height: var(--sys-typography-label-lineHeight);
    }

    .helper,
    .error {
      font-family: var(--sys-typography-caption-fontFamily);
      font-size: var(--sys-typography-caption-fontSize);
      font-weight: var(--sys-typography-caption-fontWeight);
      line-height: var(--sys-typography-caption-lineHeight);
    }

    .helper {
      color: var(--sys-color-text-secondary);
    }

    .error {
      color: var(--sys-color-text-danger);
    }
  `;

  /** Id of the wrapped control — mirrors native `<label for>`. Auto-assigned to the slotted control if it has none. */
  @property({ type: String }) for = '';
  /** Visible label for the wrapped control. */
  @property({ type: String }) label = '';
  /** Non-error descriptive text, always shown regardless of error state. */
  @property({ type: String, attribute: 'helper-text' }) helperText = '';
  /** Error message. Rendered with `role="alert"` when set. */
  @property({ type: String }) error = '';

  @query('slot') private slotEl!: HTMLSlotElement;

  private readonly internalId = `gh-form-field-${++formFieldIdCounter}`;

  /** The id `syncSlottedControl` itself last assigned, so a later sync can tell
   *  "still ours, safe to refresh" apart from "consumer set their own after us". */
  private lastAssignedId: string | undefined;
  /** The `aria-label` `syncSlottedControl` itself last set (null: none), so a
   *  later sync can tell its own value apart from a consumer's. */
  private ownAriaLabel: string | null = null;
  /** Likewise for `aria-description`. */
  private ownAriaDescription: string | null = null;
  /** The control the ownership fields above refer to. A replacement control
   *  starts with no owned attributes, so its own values are kept. */
  private ownedControl: Element | null = null;
  /** Whether `syncSlottedControl` itself is the one currently asserting `aria-invalid`. */
  private weSetAriaInvalid = false;

  private get baseId(): string {
    return this.for || this.internalId;
  }

  /** Id of the rendered helper-text element. */
  get helperId(): string {
    return `${this.baseId}-helper`;
  }

  /** Id of the rendered error-text element. */
  get errorId(): string {
    return `${this.baseId}-error`;
  }

  /** The single wrapped control — the first light-DOM child. */
  private get slottedControl(): Element | null {
    return this.children[0] ?? null;
  }

  private readonly handleSlotChange = (): void => {
    this.syncSlottedControl();
  };

  protected override firstUpdated(): void {
    this.slotEl.addEventListener('slotchange', this.handleSlotChange);
    this.syncSlottedControl();
  }

  override disconnectedCallback(): void {
    this.slotEl?.removeEventListener('slotchange', this.handleSlotChange);
    super.disconnectedCallback();
  }

  protected override updated(changed: PropertyValues): void {
    if (
      changed.has('for') ||
      changed.has('label') ||
      changed.has('helperText') ||
      changed.has('error')
    ) {
      this.syncSlottedControl();
    }
  }

  private syncSlottedControl(): void {
    const control = this.slottedControl;
    if (!control) {
      return;
    }

    // Assign `baseId` unless the control already carries its own id we didn't
    // set — that's a consumer-chosen id (e.g. targeted elsewhere) and must be
    // left alone. An id we previously assigned is fair game to refresh (e.g.
    // `for` changed after mount), since it's not consumer-chosen.
    if (!control.id || control.id === this.lastAssignedId) {
      control.id = this.baseId;
      this.lastAssignedId = this.baseId;
    }

    if (control !== this.ownedControl) {
      this.ownedControl = control;
      this.ownAriaLabel = null;
      this.ownAriaDescription = null;
      this.weSetAriaInvalid = false;
    }

    // Name and describe the control with text (see the class comment). A
    // consumer-set value is left alone; only a value *we* set is refreshed.
    this.ownAriaLabel = this.syncOwnedAttribute(
      control,
      'aria-label',
      this.label,
      this.ownAriaLabel,
    );
    const description = [this.helperText, this.error].filter((text) => text !== '').join(' ');
    this.ownAriaDescription = this.syncOwnedAttribute(
      control,
      'aria-description',
      description,
      this.ownAriaDescription,
    );

    // Same non-destructive principle for aria-invalid: only touch it while
    // asserting an error, or clearing an assertion we made ourselves —
    // never clobber a value a consumer set independently.
    if (this.error !== '') {
      control.setAttribute('aria-invalid', 'true');
      this.weSetAriaInvalid = true;
    } else if (this.weSetAriaInvalid) {
      control.removeAttribute('aria-invalid');
      this.weSetAriaInvalid = false;
    }
  }

  /**
   * Sets `name` to `value` (removing it when `value` is empty) — but only while
   * the attribute is absent or still holds the value we last set. Returns the
   * value we now own, or null when we own none.
   */
  private syncOwnedAttribute(
    control: Element,
    name: string,
    value: string,
    owned: string | null,
  ): string | null {
    const current = control.getAttribute(name);
    if (current !== null && current !== owned) {
      return null;
    }
    if (value === '') {
      control.removeAttribute(name);
      return null;
    }
    control.setAttribute(name, value);
    return value;
  }

  private readonly handleLabelClick = (): void => {
    (this.slottedControl as HTMLElement | null)?.focus();
  };

  protected override render(): unknown {
    const hasHelperText = this.helperText !== '';
    const hasError = this.error !== '';
    return html`
      ${
        this.label
          ? html`<label aria-hidden="true" @click=${this.handleLabelClick}>${this.label}</label>`
          : nothing
      }
      <slot></slot>
      ${
        hasHelperText
          ? html`<span id=${this.helperId} class="helper">${this.helperText}</span>`
          : nothing
      }
      ${
        hasError
          ? html`<span id=${this.errorId} role="alert" class="error">${this.error}</span>`
          : nothing
      }
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-form-field': GhFormField;
  }
}
