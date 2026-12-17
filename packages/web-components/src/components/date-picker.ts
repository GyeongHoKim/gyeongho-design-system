import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import type { SketchDrawable, SketchOptions } from '@ghds/sketch-core';
import { rectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { css, html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { FORWARDED_ARIA, isForwardedAria } from '../forwarded-aria.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';
import './calendar.js';
import './icon.js';

let datePickerUid = 0;

/**
 * `<gh-date-picker>` — a hand-drawn date field with a popover calendar.
 *
 * A read-only `<input>` shows the selected ISO date; a trigger opens a floating
 * `<gh-calendar>` (reused) positioned with `@floating-ui/dom`. Selecting a day
 * sets `value` (ISO `YYYY-MM-DD`), dispatches `change`, and closes the popover;
 * Escape and outside pointer-down also close. Form-associated. Colours, padding
 * and sketch parameters come from `@ghds/tokens` (`comp.datePicker.*`).
 */
@customElement('gh-date-picker')
export class GhDatePicker extends SketchyBase {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...SketchyBase.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        display: inline-block;
        color: var(--comp-datePicker-field-stroke-default);
      }

      :host(:focus-within) {
        color: var(--comp-datePicker-field-stroke-focus);
      }

      /* Disabled tokens, like gh-combobox and gh-input, not a faded host (GHD-144). */
      :host([disabled]) {
        color: var(--comp-datePicker-field-stroke-disabled);
      }

      .field {
        position: relative;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        gap: var(--sys-spacing-sm);
        padding: var(--comp-datePicker-padding-vertical) var(--comp-datePicker-padding-horizontal);
      }

      /* Above the sketch, whose background is opaque. */
      input,
      .trigger {
        position: relative;
      }

      input {
        border: none;
        outline: none;
        background: transparent;
        color: var(--comp-datePicker-text-value);
        font-family: var(--sys-typography-body-fontFamily);
        font-size: var(--sys-typography-body-fontSize);
        cursor: pointer;
      }

      /* Token placeholder colour, as the React and RN DatePickers use (GHD-106). */
      input::placeholder {
        color: var(--comp-datePicker-text-placeholder);
        opacity: 1;
      }

      input:disabled {
        color: var(--comp-datePicker-text-disabled);
        cursor: not-allowed;
      }

      /* A disabled field is exempt from contrast minimums, so its placeholder takes the disabled text colour. */
      input:disabled::placeholder {
        color: var(--comp-datePicker-text-disabled);
        opacity: 1;
      }

      .trigger {
        display: inline-flex;
        align-items: center;
        padding: 0;
        border: none;
        background: transparent;
        color: var(--comp-datePicker-text-value);
        cursor: pointer;
      }

      .trigger:disabled {
        color: var(--comp-datePicker-text-disabled);
        cursor: not-allowed;
      }

      .popover {
        position: fixed;
        left: 0;
        top: 0;
        z-index: var(--sys-zIndex-popover, var(--sys-zIndex-dropdown));
        display: none;
      }

      .popover.open {
        display: block;
      }

      .sketch-fill {
        fill: var(--comp-datePicker-field-bg-default);
        stroke: none;
      }

      :host([disabled]) .sketch-fill {
        fill: var(--comp-datePicker-field-bg-disabled);
      }
    `,
  ];

  /** Selected date as an ISO `YYYY-MM-DD` string. */
  @property({ type: String, reflect: true }) value = '';
  /** Submitted control name. */
  @property({ type: String }) name = '';
  /** Placeholder shown when no date is selected. */
  @property({ type: String }) placeholder = 'Select a date';
  /** Accessible label for the field. */
  @property({ type: String }) label = '';
  /** Disables interaction and form participation. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  @state() private open = false;

  @query('.field') private fieldEl!: HTMLElement;
  @query('.popover') private popoverEl?: HTMLElement;

  private readonly internals: ElementInternals = this.attachInternals();
  private readonly uid = `gh-date-picker-${datePickerUid++}`;
  private defaultValue = '';
  private cleanupAutoUpdate?: () => void;

  protected override get frame(): HTMLElement {
    return this.fieldEl ?? this;
  }

  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  protected override firstUpdated(): void {
    super.firstUpdated();
    this.defaultValue = this.value;
    this.internals.setFormValue(this.value || null);
  }

  override disconnectedCallback(): void {
    document.removeEventListener('pointerdown', this.onOutsidePointerDown);
    this.cleanupAutoUpdate?.();
    super.disconnectedCallback();
  }

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (this.open && !event.composedPath().includes(this)) {
      this.close();
    }
  };

  private toggle(): void {
    if (this.disabled) {
      return;
    }
    this.open ? this.close() : void this.show();
  }

  private async show(): Promise<void> {
    this.open = true;
    document.addEventListener('pointerdown', this.onOutsidePointerDown);
    await this.updateComplete;
    // Disabled in the meantime, so there is nothing to position.
    if (!this.open) {
      return;
    }
    this.cleanupAutoUpdate?.();
    const field = this.fieldEl;
    const popover = this.popoverEl;
    if (field && popover) {
      this.cleanupAutoUpdate = autoUpdate(field, popover, () => {
        computePosition(field, popover, {
          strategy: 'fixed',
          placement: 'bottom-start',
          middleware: [
            offset(Number.parseFloat(tokens.sys.spacing.xs)),
            flip(),
            shift({ padding: Number.parseFloat(tokens.sys.spacing.sm) }),
          ],
        }).then(({ x, y }) => {
          popover.style.left = `${x}px`;
          popover.style.top = `${y}px`;
        });
      });
    }
  }

  private close(): void {
    this.open = false;
    this.cleanupAutoUpdate?.();
    this.cleanupAutoUpdate = undefined;
    document.removeEventListener('pointerdown', this.onOutsidePointerDown);
  }

  private readonly onCalendarSelect = (event: Event): void => {
    if (this.disabled) {
      return;
    }
    this.value = (event as CustomEvent<string>).detail;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    this.close();
  };

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      this.close();
    }
  };

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    // A field disabled while open closes, so no date can be picked (GHD-145).
    if (changed.has('disabled') && this.disabled) {
      this.close();
    }
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('value') || changed.has('disabled')) {
      this.internals.setFormValue(this.value || null);
    }
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  protected override sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    return rectangle(0, 0, width, height, options);
  }

  protected override sketchParams(): SketchParams {
    return {
      roughness: tokens.comp.datePicker.sketch.roughness,
      bowing: tokens.comp.datePicker.sketch.bowing,
      fillStyle: 'solid',
    };
  }

  /**
   * `aria-label` and `aria-description` set on the host are forwarded to the inner `<input>`,
   * the element that is the control, as gh-button forwards its host ARIA. This
   * is how a wrapping `gh-form-field` names and describes this control
   * (GHD-106). A visible `label` still takes precedence for the name.
   *
   * Spread `super.observedAttributes` so Lit's own reactive attributes stay observed.
   */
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

  protected override render(): unknown {
    const popoverId = `${this.uid}-popover`;
    return html`<div class="field" @keydown=${this.onKeydown}>
        ${this.renderSketch()}
        <input
          type="text"
          readonly
          aria-label=${this.label || this.getAttribute('aria-label') || nothing}
          aria-description=${this.getAttribute('aria-description') || nothing}
          placeholder=${this.placeholder}
          .value=${this.value}
          ?disabled=${this.disabled}
          @click=${() => this.toggle()}
        />
        <!-- The disclosure state lives on the button: aria-expanded is not allowed on a
             textbox (GHD-106), and the React/RN DatePickers put it on their trigger too. -->
        <button
          class="trigger"
          type="button"
          aria-label="Open calendar"
          aria-haspopup="dialog"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-controls=${popoverId}
          ?disabled=${this.disabled}
          @click=${() => this.toggle()}
        >
          <gh-icon name="calendar" size="sm" style="color: inherit"></gh-icon>
        </button>
      </div>
      <div class=${this.open ? 'popover open' : 'popover'} id=${popoverId} @keydown=${this.onKeydown}>
        <!-- live(): the calendar sets its own value, which a disabled field does not take. -->
        <gh-calendar .value=${live(this.value)} @select=${this.onCalendarSelect}></gh-calendar>
      </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-date-picker': GhDatePicker;
  }
}
