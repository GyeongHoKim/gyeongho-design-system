import { css, html, LitElement, nothing, type PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { releaseOwnedAttributes, syncOwnedAttribute } from '../owned-attributes.js';
import { uniqueId } from '../unique-id.js';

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
 * or `aria-describedby` is never replaced.
 *
 * A consumer `aria-describedby` takes precedence over `aria-description` in the
 * accessible-description computation. So when the control has one, this element
 * also puts the helper/error text in a hidden `<span>` it appends to its own
 * light DOM, where an ID reference can reach it, and adds the span's id after
 * the consumer's (GHD-109). Both are taken away when they are no longer needed.
 * This reaches native controls and `gh-button`; the other GHDS controls do not
 * forward a host `aria-describedby` to their inner control, and announce the
 * forwarded `aria-description`.
 *
 * Everything re-syncs whenever `for`/`label`/`helperText`/`error`, the slotted
 * content or the control's `aria-describedby` changes:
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

  private readonly internalId = uniqueId('gh-form-field');

  /** The id `syncSlottedControl` itself last assigned, so a later sync can tell
   *  "still ours, safe to refresh" apart from "consumer set their own after us". */
  private lastAssignedId: string | undefined;
  /** The control this element last wrote ARIA onto; released when it leaves. */
  private ownedControl: Element | null = null;
  /** Light-DOM copy of the helper/error text; exists only while it is referenced. */
  private descriptionElement: HTMLSpanElement | null = null;
  /** Watches the control for an `aria-describedby` the consumer adds, rewrites or removes. */
  private describedByObserver: MutationObserver | null = null;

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

  /** The description text the control should carry: helper text, then error. */
  private get descriptionText(): string {
    // Each property is `null` once its attribute is removed.
    return [this.helperText, this.error].filter((text) => Boolean(text)).join(' ');
  }

  /** The single wrapped control — the first light-DOM child this element did not add. */
  private get slottedControl(): Element | null {
    return Array.from(this.children).find((child) => child !== this.descriptionElement) ?? null;
  }

  private readonly handleSlotChange = (): void => {
    this.syncSlottedControl();
  };

  protected override firstUpdated(): void {
    this.syncSlottedControl();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A field moved or re-attached after its first render may have had its
    // control replaced while detached, so catch up now.
    if (this.hasUpdated) {
      this.syncSlottedControl();
    }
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
    if (this.ownedControl && this.ownedControl !== control) {
      // The control left (removed, replaced or moved to another field): take
      // back what this element wrote, so it does not linger or pass for the
      // consumer's own value.
      releaseOwnedAttributes(this, this.ownedControl);
      this.describedByObserver?.disconnect();
      this.syncDescribedBy(this.ownedControl, '');
    }
    const isNewControl = this.ownedControl !== control;
    this.ownedControl = control;
    if (!control) {
      return;
    }
    if (isNewControl) {
      this.describedByObserver ??= new MutationObserver(() => {
        if (this.ownedControl) {
          this.syncDescribedBy(this.ownedControl, this.descriptionText);
        }
      });
      this.describedByObserver.observe(control, { attributeFilter: ['aria-describedby'] });
    }

    // Assign `baseId` unless the control already carries its own id we didn't
    // set — that's a consumer-chosen id (e.g. targeted elsewhere) and must be
    // left alone. An id we previously assigned is fair game to refresh (e.g.
    // `for` changed after mount), since it's not consumer-chosen.
    if (!control.id || control.id === this.lastAssignedId) {
      control.id = this.baseId;
      this.lastAssignedId = this.baseId;
    }

    // Name and describe the control with text (see the class comment). A
    // consumer-set value is left alone; only a value a field set is refreshed.
    syncOwnedAttribute(this, control, 'aria-label', this.label);
    syncOwnedAttribute(this, control, 'aria-description', this.descriptionText);
    this.syncDescribedBy(control, this.descriptionText);

    // An error is always asserted; clearing it removes only an aria-invalid a
    // field set, never one the consumer set independently.
    syncOwnedAttribute(
      this,
      control,
      'aria-invalid',
      this.error ? 'true' : '',
      Boolean(this.error),
    );
  }

  /**
   * Adds `description` to a consumer-set `aria-describedby`, which would
   * otherwise hide the `aria-description` (see the class comment), or takes it
   * away when there is no text or no consumer description to add it to.
   */
  private syncDescribedBy(control: Element, description: string): void {
    const ownId = `${this.internalId}-helper-error-copy`;
    const current = control.getAttribute('aria-describedby');
    // HTML splits ID lists on ASCII whitespace only, so `\s` would break an id with a NBSP.
    const ids = (current ?? '').split(/[\t\n\f\r ]+/).filter(Boolean);
    const consumerIds = ids.filter((id) => id !== ownId);

    if (!description || consumerIds.length === 0) {
      this.descriptionElement?.remove();
      this.descriptionElement = null;
      if (consumerIds.length === ids.length) {
        return;
      }
      if (consumerIds.length > 0) {
        control.setAttribute('aria-describedby', consumerIds.join(' '));
      } else {
        control.removeAttribute('aria-describedby');
      }
      return;
    }

    if (!this.descriptionElement) {
      this.descriptionElement = document.createElement('span');
      this.descriptionElement.id = ownId;
      this.descriptionElement.hidden = true;
      // A page rule like `gh-form-field > * { display: block }` beats `hidden`.
      this.descriptionElement.style.display = 'none';
    }
    if (this.descriptionElement.textContent !== description) {
      this.descriptionElement.textContent = description;
    }
    if (this.descriptionElement.parentNode !== this) {
      this.append(this.descriptionElement);
    }
    if (consumerIds.length === ids.length) {
      control.setAttribute('aria-describedby', `${current} ${ownId}`);
    }
  }

  private readonly handleLabelClick = (): void => {
    const control = this.slottedControl as HTMLElement | null;
    control?.focus();
    // A click opens the list of a gh-combobox; focus alone does not (GHD-135).
    if (control?.localName === 'gh-combobox') {
      control.click();
    }
  };

  protected override render(): unknown {
    const hasHelperText = Boolean(this.helperText);
    const hasError = Boolean(this.error);
    return html`
      ${
        this.label
          ? html`<label aria-hidden="true" @click=${this.handleLabelClick}>${this.label}</label>`
          : nothing
      }
      <slot @slotchange=${this.handleSlotChange}></slot>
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
