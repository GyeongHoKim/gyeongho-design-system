import { autoUpdate, computePosition, flip, offset, shift, size } from '@floating-ui/dom';
import type { SketchDrawable, SketchOptions } from '@ghds/sketch-core';
import { rectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { css, html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { FORWARDED_ARIA, isForwardedAria } from '../forwarded-aria.js';
import { isComposing } from '../is-composing.js';
import { scrollToOption, watchListHeight } from '../scroll-to-option.js';
import {
  type GhSelectOption,
  getSelectOptionId,
  renderSelectListbox,
  selectOptionStyles,
} from '../select-options.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';
import type { GhSelectListbox } from './select-listbox.js';
import './select-listbox.js';

export type { GhSelectOption };

let comboboxUid = 0;

/**
 * `<gh-combobox>` — a hand-drawn searchable select (autocomplete).
 *
 * A real `<input role="combobox">` filters the supplied `options` as the user
 * types and reveals a floating `<gh-select-listbox>` (reused from `gh-select`).
 * Only typed text filters: opening the list again after a selection shows every
 * option, and closing without choosing drops the typed text (GHD-116).
 * A click, ArrowDown or typing opens the list; focus alone does not (GHD-135).
 * Arrow keys move the highlight, Enter selects, Escape closes. Form-associated
 * (submits `value` under `name`). Colours, padding and sketch parameters come
 * from `@ghds/tokens` (`comp.combobox.*`).
 *
 * `label` is shown above the field and names the input, as on `gh-select`
 * (GHD-114). To name it without a visible label, set `aria-label` on the host.
 */
@customElement('gh-combobox')
export class GhCombobox extends SketchyBase {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...SketchyBase.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = [
    SketchyBase.sketchStyles,
    selectOptionStyles,
    css`
      :host {
        display: inline-block;
        color: var(--comp-combobox-stroke-default);
      }

      /* Disabled tokens, like gh-input and gh-select, not a faded host (GHD-110). */
      :host([disabled]) {
        color: var(--comp-combobox-stroke-disabled);
      }

      label {
        display: block;
        margin-block-end: var(--sys-spacing-xs);
        font-family: var(--sys-typography-label-fontFamily);
        font-size: var(--sys-typography-label-fontSize);
        font-weight: var(--sys-typography-label-fontWeight);
        line-height: var(--sys-typography-label-lineHeight);
        color: var(--sys-color-text-secondary);
      }

      .field {
        position: relative;
        box-sizing: border-box;
        display: inline-flex;
        width: 100%;
      }

      :host(:focus-within) {
        color: var(--comp-combobox-stroke-focus);
      }

      input {
        position: relative;
        box-sizing: border-box;
        width: 100%;
        margin: 0;
        padding: var(--comp-combobox-padding-vertical) var(--comp-combobox-padding-horizontal);
        border: none;
        outline: none;
        background: transparent;
        color: var(--comp-combobox-text-value);
        font-family: var(--sys-typography-body-fontFamily);
        font-size: var(--sys-typography-body-fontSize);
        line-height: var(--sys-typography-body-lineHeight);
      }

      /* Placeholder is text: it uses its own token, which meets 4.5:1 (GHD-108). */
      input::placeholder {
        color: var(--comp-combobox-text-placeholder);
        opacity: 1;
      }

      /* A disabled field is exempt from contrast minimums, so its placeholder takes the disabled text colour. */
      input:disabled::placeholder {
        color: var(--comp-combobox-text-disabled);
        opacity: 1;
      }

      input:disabled {
        color: var(--comp-combobox-text-disabled);
        cursor: not-allowed;
      }

      .sketch-fill {
        fill: var(--comp-combobox-bg-default);
        stroke: none;
      }

      :host([disabled]) .sketch-fill {
        fill: var(--comp-combobox-bg-disabled);
      }
    `,
  ];

  /** All selectable options. */
  @property({ type: Array }) options: GhSelectOption[] = [];
  /** Current selected value. Mirrored to the form value. */
  @property({ type: String, reflect: true }) value = '';
  /** Submitted control name. */
  @property({ type: String }) name = '';
  /** Placeholder shown in the empty input. */
  @property({ type: String }) placeholder = '';
  /** Optional visible label, also the accessible name. */
  @property({ type: String }) label = '';
  /** Disables interaction and form participation. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  @state() private open = false;
  /**
   * What the user typed since the list last closed, which filters the list. Without a
   * search the field shows the selected label, which is not a filter (GHD-116). That
   * label is never stored, so it follows `value` and `options` (GHD-133).
   */
  @state() private search?: string;
  @state() private highlightedValue = '';

  @query('.field') private fieldEl!: HTMLElement;
  @query('input') private inputEl!: HTMLInputElement;
  @query('gh-select-listbox') private listboxEl!: GhSelectListbox;

  private readonly internals: ElementInternals = this.attachInternals();
  private readonly comboId = `gh-combobox-${++comboboxUid}`;
  private cleanupAutoUpdate?: () => void;
  private stopWatchingHeight?: () => void;
  /** The rows of the open list at the last change, to tell new options from an equal array. */
  private shownRows = '';

  constructor() {
    super();
    this.addEventListener('click', this.onHostClick);
  }

  protected override get frame(): HTMLElement {
    return this.fieldEl ?? this;
  }

  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  private get filtered(): GhSelectOption[] {
    const q = this.search?.trim().toLowerCase();
    if (!q) {
      return this.options;
    }
    return this.options.filter((option) => option.label.toLowerCase().includes(q));
  }

  private enabled(): GhSelectOption[] {
    return this.filtered.filter((option) => !option.disabled);
  }

  protected override sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    return rectangle(0, 0, width, height, options);
  }

  protected override sketchParams(): SketchParams {
    return {
      roughness: tokens.comp.combobox.sketch.roughness,
      bowing: tokens.comp.combobox.sketch.bowing,
      fillStyle: 'solid',
    };
  }

  private openList(): void {
    if (this.disabled || this.open) {
      return;
    }
    this.open = true;
  }

  // A `<label for>` outside sends its click to the host itself. Clicks from the shadow
  // root also end here, and one on an option must not open the list again (GHD-135).
  private readonly onHostClick = (event: Event): void => {
    if (event.composedPath()[0] === this) {
      // A click from a script moves no focus, and the list closes when the focus leaves.
      this.inputEl?.focus();
      this.openList();
    }
  };

  /** Closes without choosing, and drops an unfinished search. */
  private closeList(): void {
    this.open = false;
    this.highlightedValue = '';
    this.search = undefined;
  }

  private get fieldText(): string {
    return this.search ?? this.options.find((o) => o.value === this.value)?.label ?? '';
  }

  /** Highlights the selected option, so Enter keeps it, or the first one when there is none. */
  private highlightStart(): void {
    const enabled = this.enabled();
    const selected = enabled.find((option) => option.value === this.value);
    this.highlight((selected ?? enabled[0])?.value ?? '');
  }

  /** Moves the highlight from the keyboard, and scrolls the list to it. */
  private highlight(value: string): void {
    this.highlightedValue = value;
    this.showOption(value);
  }

  private get listElement(): HTMLElement | null {
    return this.renderRoot.querySelector('[role="listbox"]');
  }

  /** Scrolls the open list to the option with this value. */
  private showOption(value: string): boolean {
    return scrollToOption(
      this.listElement,
      this.shadowRoot?.getElementById(getSelectOptionId(this.comboId, value)) ?? null,
    );
  }

  private moveHighlight(direction: 1 | -1): void {
    const enabled = this.enabled();
    if (enabled.length === 0) {
      return;
    }
    const currentIndex = enabled.findIndex((option) => option.value === this.highlightedValue);
    if (currentIndex === -1) {
      this.highlightStart();
      return;
    }
    const nextIndex = Math.min(Math.max(currentIndex + direction, 0), enabled.length - 1);
    this.highlight(enabled[nextIndex]?.value ?? '');
  }

  private commit(nextValue: string): void {
    if (this.disabled) {
      return;
    }
    const option = this.options.find((o) => o.value === nextValue);
    if (!option || option.disabled) {
      return;
    }
    this.value = nextValue;
    this.closeList();
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    this.inputEl?.focus();
  }

  private readonly onInput = (): void => {
    this.search = this.inputEl.value;
    this.openList();
    this.highlightedValue = this.enabled()[0]?.value ?? '';
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.disabled) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.open) {
          this.openList();
          this.highlightStart();
        } else {
          this.moveHighlight(1);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (this.open) {
          this.moveHighlight(-1);
        }
        break;
      case 'Enter':
        if (this.open && this.highlightedValue && !isComposing(event)) {
          event.preventDefault();
          this.commit(this.highlightedValue);
        }
        break;
      case 'Escape':
        if (this.open && !isComposing(event)) {
          event.preventDefault();
          this.closeList();
        }
        break;
    }
  };

  // Focus moved on, so the list must not stay open behind it. A Tab keydown is not
  // enough to tell: an IME also uses Tab. When only the window loses focus, the input
  // stays the active element and the search stays (GHD-134).
  private readonly onBlur = (): void => {
    if (this.open && this.shadowRoot?.activeElement !== this.inputEl) {
      this.closeList();
    }
  };

  private readonly onOptionSelect = (event: Event): void => {
    this.commit((event as CustomEvent<{ value: string }>).detail.value);
  };

  private readonly onOptionHighlight = (event: Event): void => {
    this.highlightedValue = (event as CustomEvent<{ value: string }>).detail.value;
  };

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (!this.open) {
      return;
    }
    const path = event.composedPath();
    if (!path.includes(this) && !path.includes(this.listboxEl)) {
      this.closeList();
    }
  };

  /** The id of the highlighted option, for `aria-activedescendant` on the control. */
  private get activeOptionId(): string | undefined {
    // An empty `highlightedValue` means no highlight, though an option may have an empty value.
    const isShown =
      this.open &&
      this.highlightedValue !== '' &&
      this.filtered.some((option) => option.value === this.highlightedValue);
    return isShown ? getSelectOptionId(this.comboId, this.highlightedValue) : undefined;
  }

  private startPositioning(): void {
    // A list that closes and opens again before the next render was never stopped.
    this.stopPositioning();
    if (!this.fieldEl || !this.listboxEl) {
      return;
    }
    this.stopWatchingHeight = watchListHeight(this.listElement, () =>
      this.showOption(this.highlightedValue || this.value),
    );
    this.cleanupAutoUpdate = autoUpdate(this.fieldEl, this.listboxEl, () => {
      computePosition(this.fieldEl, this.listboxEl, {
        placement: 'bottom-start',
        strategy: 'fixed',
        middleware: [
          offset(Number.parseFloat(tokens.sys.spacing.xs)),
          flip(),
          shift({ padding: Number.parseFloat(tokens.sys.spacing.sm) }),
          size({
            padding: Number.parseFloat(tokens.sys.spacing.sm),
            apply: ({ rects, availableHeight }) => {
              Object.assign(this.listboxEl.style, {
                minWidth: `${rects.reference.width}px`,
                maxHeight: `${availableHeight}px`,
              });
            },
          }),
        ],
      }).then(({ x, y }) => {
        Object.assign(this.listboxEl.style, { position: 'fixed', left: `${x}px`, top: `${y}px` });
      });
    });
  }

  private stopPositioning(): void {
    this.cleanupAutoUpdate?.();
    this.cleanupAutoUpdate = undefined;
    this.stopWatchingHeight?.();
    this.stopWatchingHeight = undefined;
  }

  override disconnectedCallback(): void {
    document.removeEventListener('pointerdown', this.onOutsidePointerDown);
    this.stopPositioning();
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    // A combobox disabled while open closes, so its options cannot be chosen,
    // and drops an uncommitted query so the field shows the selected label.
    if (changed.has('disabled') && this.disabled) {
      this.closeList();
    }
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('value') || changed.has('disabled')) {
      this.internals.setFormValue(this.value || null);
    }
    // Typing or new options change the rows, so the highlighted one can be anywhere in
    // the list. Compared by content: an owner often passes an equal array again.
    if (this.open && (changed.has('open') || changed.has('search') || changed.has('options'))) {
      const rows = JSON.stringify(this.filtered.map((o) => [o.value, o.label, !!o.disabled]));
      // Opening scrolls by itself, once the height of the list is known.
      if (!changed.has('open') && (changed.has('search') || rows !== this.shownRows)) {
        this.showOption(this.highlightedValue);
      }
      this.shownRows = rows;
    }
    if (changed.has('open')) {
      if (this.open) {
        this.startPositioning();
        this.measure();
        document.addEventListener('pointerdown', this.onOutsidePointerDown);
      } else {
        this.stopPositioning();
        document.removeEventListener('pointerdown', this.onOutsidePointerDown);
      }
    }
  }

  formResetCallback(): void {
    this.value = '';
    this.search = undefined;
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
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
    const listboxId = `${this.comboId}-listbox`;
    const inputId = `${this.comboId}-input`;
    return html`${this.label ? html`<label for=${inputId}>${this.label}</label>` : nothing}
      <div class="field">
        ${this.renderSketch()}
        <input
          id=${inputId}
          type="text"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-controls=${listboxId}
          aria-activedescendant=${this.activeOptionId ?? nothing}
          aria-label=${this.label ? nothing : this.getAttribute('aria-label') || nothing}
          aria-description=${this.getAttribute('aria-description') || nothing}
          placeholder=${this.placeholder || nothing}
          .value=${live(this.fieldText)}
          ?disabled=${this.disabled}
          @input=${this.onInput}
          @click=${() => this.openList()}
          @blur=${this.onBlur}
          @keydown=${this.onKeyDown}
        />
      </div>
      <gh-select-listbox ?open=${this.open}>
        ${renderSelectListbox({
          id: listboxId,
          label: this.label || this.getAttribute('aria-label'),
          options: this.filtered,
          value: this.value,
          highlightedValue: this.highlightedValue,
          hostId: this.comboId,
          onSelect: this.onOptionSelect,
          onHighlight: this.onOptionHighlight,
        })}
      </gh-select-listbox>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-combobox': GhCombobox;
  }
}
