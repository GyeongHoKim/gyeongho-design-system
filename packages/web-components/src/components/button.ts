import type { SketchDrawable, SketchOptions } from '@ghds/sketch-core';
import { rectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { css, html, type PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';
import { slottedLink } from '../slotted-link.js';

export type GhButtonVariant = 'primary' | 'danger' | 'neutral';
export type GhButtonType = 'button' | 'submit' | 'reset';

/**
 * `<gh-button>` — a hand-drawn button.
 *
 * The visible box is a sketchy rectangle from `@ghds/sketch-core` (filled for
 * `primary`/`danger`, outline-only for `neutral` until hovered); a
 * real (focusable, keyboard-operable) `<button>` sits on top and owns the
 * semantics. Colors, padding and sketch roughness/bowing all come from
 * `comp.button.*` / `sys.*` tokens. Form-associated, so `type="submit"`/`"reset"`
 * drive the containing form.
 *
 * Accessibility: the host is role-less and the inner `<button>`/`<a>` is the
 * single control in the accessibility tree. An `aria-label` set on the host is
 * forwarded to that control and names it.
 *
 * Set `href` to render the control as a link (`<a>`) instead of a `<button>` —
 * for navigation actions that should look like a button (e.g. a language
 * switcher) but must remain real, right-clickable, keyboard-focusable links.
 * `target`/`rel` are forwarded to the anchor. `disabled` still renders a
 * `<button>` (a link cannot be truly disabled).
 *
 * For links that must exist before JavaScript runs (static HTML, crawlers,
 * no-JS visitors), put the anchor in light DOM instead:
 * `<gh-button variant="primary"><a href="/start/">Get started</a></gh-button>`.
 * When the button's only child is an `<a href>`, that anchor is the control:
 * the component renders no inner `<button>`/`<a>` (so anchors never nest, even
 * with `href` set) and styles the slotted anchor to fill the button. The
 * consumer owns its `href`/`target`/`rel`/`aria-label`. `disabled` cannot
 * remove a light-DOM link, so it marks the anchor `aria-disabled="true"`,
 * takes it out of the tab order and blocks activation until re-enabled.
 */
@customElement('gh-button')
export class GhButton extends SketchyBase {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...SketchyBase.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = [
    SketchyBase.sketchStyles,
    css`
      /*
       * Colours mirror the React Button (GHD-77): primary/danger are filled with
       * comp.button.bg.* and labelled with comp.button.text.*; neutral stays
       * outline-only until hovered/pressed. The label/text colour is the host
       * colour, the outline paints with --ghds-button-stroke-color and the
       * solid fill region with --ghds-sketch-fill-color.
       */
      :host {
        display: inline-block;
        cursor: pointer;
        color: var(--comp-button-text-primary);
        --ghds-button-stroke-color: var(--comp-button-stroke-primary);
        --ghds-sketch-fill-color: var(--comp-button-bg-primary-default);
      }

      :host(:not([disabled]):hover) {
        --ghds-sketch-fill-color: var(--comp-button-bg-primary-hover);
      }

      :host(:not([disabled]):active) {
        --ghds-sketch-fill-color: var(--comp-button-bg-primary-active);
      }

      :host([variant='danger']) {
        color: var(--comp-button-text-danger);
        --ghds-button-stroke-color: var(--comp-button-stroke-danger);
        --ghds-sketch-fill-color: var(--comp-button-bg-danger-default);
      }

      :host([variant='danger']:not([disabled]):hover) {
        --ghds-sketch-fill-color: var(--comp-button-bg-danger-hover);
      }

      :host([variant='danger']:not([disabled]):active) {
        --ghds-sketch-fill-color: var(--comp-button-bg-danger-active);
      }

      :host([variant='neutral']) {
        color: var(--comp-button-text-neutral);
        --ghds-button-stroke-color: var(--comp-button-stroke-neutral);
        --ghds-sketch-fill-color: transparent;
      }

      :host([variant='neutral']:not([disabled]):hover) {
        --ghds-sketch-fill-color: var(--comp-button-bg-neutral-hover);
      }

      :host([variant='neutral']:not([disabled]):active) {
        --ghds-sketch-fill-color: var(--comp-button-bg-neutral-active);
      }

      :host([disabled]) {
        color: var(--comp-button-text-disabled);
        cursor: not-allowed;
        --ghds-button-stroke-color: var(--comp-button-stroke-neutral);
        --ghds-sketch-fill-color: var(--comp-button-bg-primary-disabled);
      }

      :host([disabled][variant='neutral']) {
        --ghds-sketch-fill-color: transparent;
      }

      .sketch-stroke {
        stroke: var(--ghds-button-stroke-color, currentColor);
      }

      /* The solid fill region is a filled area, not a stroked outline. */
      .sketch-fill {
        fill: var(--ghds-sketch-fill-color, transparent);
        stroke: none;
      }

      button,
      a {
        appearance: none;
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--sys-spacing-sm);
        width: 100%;
        box-sizing: border-box;
        margin: 0;
        padding: var(--comp-button-padding-vertical) var(--comp-button-padding-horizontal);
        background: transparent;
        border: none;
        color: currentColor;
        text-decoration: none;
        font-family: var(--sys-typography-label-fontFamily);
        font-size: var(--sys-typography-label-fontSize);
        font-weight: var(--sys-typography-label-fontWeight);
        line-height: var(--sys-typography-label-lineHeight);
        cursor: inherit;
      }

      .label {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: var(--sys-spacing-sm);
      }

      button:focus-visible,
      a:focus-visible {
        outline: var(--sys-border-width-thick) solid var(--comp-button-focus-ring);
        outline-offset: var(--sys-spacing-xs);
        border-radius: var(--sys-radius-sm);
      }

      button:disabled {
        cursor: not-allowed;
      }

      /*
       * Light-DOM link mode (GHD-71): the slotted <a href> is the control, so it
       * takes the inner control's box (padding, typography) and fills the button.
       */
      .control {
        position: relative;
        display: flex;
        width: 100%;
        box-sizing: border-box;
      }

      .control > .label {
        display: flex;
        flex: 1;
      }

      /*
       * Page styles beat ::slotted() rules for normal declarations, so a global
       * "a { color; text-decoration }" would repaint the label; !important
       * keeps the button's own label colour and undecorated text.
       */
      ::slotted(a) {
        display: inline-flex;
        flex: 1;
        align-items: center;
        justify-content: center;
        gap: var(--sys-spacing-sm);
        box-sizing: border-box;
        padding: var(--comp-button-padding-vertical) var(--comp-button-padding-horizontal);
        color: currentColor !important;
        text-decoration: none !important;
        font-family: var(--sys-typography-label-fontFamily);
        font-size: var(--sys-typography-label-fontSize);
        font-weight: var(--sys-typography-label-fontWeight);
        line-height: var(--sys-typography-label-lineHeight);
        cursor: inherit;
      }

      ::slotted(a:focus-visible) {
        outline: var(--sys-border-width-thick) solid var(--comp-button-focus-ring);
        outline-offset: var(--sys-spacing-xs);
        border-radius: var(--sys-radius-sm);
      }

      :host([disabled]) ::slotted(a) {
        pointer-events: none;
      }
    `,
  ];

  /** Visual/semantic colour role. */
  @property({ type: String, reflect: true }) variant: GhButtonVariant = 'primary';
  /** Native button behaviour for form association. */
  @property({ type: String }) type: GhButtonType = 'button';
  /** Disables interaction and dims the control. */
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** When set (and not disabled), renders the control as a link (`<a href>`). */
  @property({ type: String }) href?: string;
  /** Anchor `target`, forwarded only when `href` is set. */
  @property({ type: String }) target?: string;
  /** Anchor `rel`, forwarded only when `href` is set. */
  @property({ type: String }) rel?: string;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The light-DOM anchor this button marked disabled, so it can be restored. */
  private disabledLink: HTMLAnchorElement | null = null;

  constructor() {
    super();
    // Capture phase: runs before the slotted anchor's own listeners.
    this.addEventListener('click', this.blockDisabledLink, { capture: true });
  }

  /** True when the control should render (and expose semantics) as a link. */
  private get isLink(): boolean {
    return this.href !== undefined && this.href !== '' && !this.disabled;
  }

  /** The consumer's light-DOM `<a href>` when it is the button's only child (GHD-71). */
  private get slottedAnchor(): HTMLAnchorElement | null {
    return slottedLink(this);
  }

  /**
   * True when the button is a link rather than a form button: it wraps a
   * light-DOM `<a href>`, or it has a non-empty `href` and is not disabled.
   */
  get linkMode(): boolean {
    return this.slottedAnchor !== null || this.isLink;
  }

  /**
   * Re-render when the host's `aria-label` changes so it can be forwarded to the
   * inner control (see {@link hostAriaLabel}).
   */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'aria-label'];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'aria-label' && old !== value) {
      this.requestUpdate();
    }
  }

  /**
   * The host's `aria-label`, forwarded to the inner `<button>`/`<a>` (GHD-67).
   *
   * The inner control is the only element with a role: the host stays role-less
   * (no `ElementInternals.role`), so one `<gh-button>` is exactly one button
   * (or link) in the accessibility tree, and an `aria-label` set on the host
   * names that one control.
   */
  private get hostAriaLabel(): string | undefined {
    return this.getAttribute('aria-label') ?? undefined;
  }

  /** Button box: a sketchy rectangle (outline + solid fill) filling the measured box. */
  protected override sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    return rectangle(0, 0, width, height, options);
  }

  /** Roughness/bowing come from the button's own component tokens. */
  protected override sketchParams(): SketchParams {
    return {
      roughness: tokens.comp.button.sketch.roughness,
      bowing: tokens.comp.button.sketch.bowing,
      fillStyle: 'solid',
    };
  }

  /** The form this button belongs to, like a native button's `form`. */
  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  /** Forward focus to a light-DOM link, the real focus target. */
  override focus(options?: FocusOptions): void {
    const anchor = this.slottedAnchor;
    if (anchor) anchor.focus(options);
    else super.focus(options);
  }

  /** Forward programmatic clicks to a light-DOM link, so `click()` follows it. */
  override click(): void {
    const anchor = this.slottedAnchor;
    if (anchor) anchor.click();
    else super.click();
  }

  /** A disabled button never lets its light-DOM link navigate. */
  private readonly blockDisabledLink = (event: MouseEvent): void => {
    const anchor = this.slottedAnchor;
    if (this.disabled && anchor && event.target instanceof Node && anchor.contains(event.target)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
  };

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncDisabledLink();
  }

  /**
   * Mirror `disabled` onto the light-DOM link: `aria-disabled` and
   * `tabindex="-1"` while disabled, removed again once enabled (or when the
   * anchor is no longer the button's link).
   */
  private syncDisabledLink(): void {
    const anchor = this.disabled ? this.slottedAnchor : null;
    if (this.disabledLink && this.disabledLink !== anchor) {
      this.disabledLink.removeAttribute('aria-disabled');
      this.disabledLink.removeAttribute('tabindex');
      this.disabledLink = null;
    }
    if (anchor && this.disabledLink !== anchor) {
      anchor.setAttribute('aria-disabled', 'true');
      anchor.setAttribute('tabindex', '-1');
      this.disabledLink = anchor;
    }
  }

  private readonly handleClick = (event: MouseEvent): void => {
    if (this.disabled) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const form = this.internals.form;
    if (!form) {
      return;
    }
    if (this.type === 'submit') {
      form.requestSubmit();
    } else if (this.type === 'reset') {
      form.reset();
    }
  };

  protected override render(): unknown {
    const contents = html`${this.renderSketch()}<span class="label"
        ><slot @slotchange=${this.handleSlotChange}></slot
      ></span>`;
    if (this.slottedAnchor) {
      // The light-DOM anchor is the control; never wrap it in another one.
      return html`<span class="control" part="button">${contents}</span>`;
    }
    if (this.isLink) {
      return html`<a
        part="button"
        href=${ifDefined(this.href)}
        target=${ifDefined(this.target)}
        rel=${ifDefined(this.rel)}
        aria-label=${ifDefined(this.hostAriaLabel)}
        >${contents}</a
      >`;
    }
    return html`<button
      part="button"
      type=${this.type}
      ?disabled=${this.disabled}
      aria-label=${ifDefined(this.hostAriaLabel)}
      @click=${this.handleClick}
    >
      ${contents}
    </button>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-button': GhButton;
  }
}
