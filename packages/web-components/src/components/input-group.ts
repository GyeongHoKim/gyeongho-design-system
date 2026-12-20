import type { SketchDrawable, SketchOptions } from '@ghds/sketch-core';
import { roundedRectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { invalidStroke } from '../forced-colors.js';
import { addLightStyles } from '../light-styles.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';
import { SlottedDisabledController } from '../slotted-disabled.js';
import { toPx } from '../units.js';

/**
 * The slotted placeholder rules of {@link GhInputGroup} as light-DOM rules, for
 * browsers that ignore `::slotted(input)::placeholder` (GHD-112). A page's own
 * placeholder rules win over slotted ones whatever their specificity, so these
 * sit in a cascade layer, which any unlayered rule beats. Safari ignores layers
 * before 15.4, and so these rules too.
 */
const PLACEHOLDER_FALLBACK_STYLES = `
@layer gh-input-group {
  gh-input-group > input::placeholder {
    color: var(--comp-inputGroup-text-placeholder);
    opacity: 1;
  }
  gh-input-group > input:disabled::placeholder {
    color: var(--comp-inputGroup-text-disabled);
    opacity: 1;
  }
}
`;

/** False only in a browser that reports it ignores the slotted placeholder rules. */
function supportsSlottedPlaceholder(): boolean {
  return typeof CSS === 'undefined' || CSS.supports('selector(::slotted(input)::placeholder)');
}

/**
 * `<gh-input-group>` — a hand-drawn field that wraps addons (icons, text,
 * buttons) and a bare `<input>` / `<gh-*>` control inside a single sketchy box.
 *
 * The box is a sketchy rounded-rectangle outline from `@ghds/sketch-core` over a
 * solid background. The sketchy outline follows the field state: the focus
 * colour on `:focus-within`, danger when `invalid`, and a muted surface when
 * `disabled`. Styled by the `comp.inputGroup.*` tokens.
 *
 * `disabled` also disables every `<input>` slotted directly into the group, as a
 * `<fieldset disabled>` would, and enabling the group takes that back without
 * touching a `disabled` the consumer set on the input (GHD-111). Addon controls
 * stay enabled, as on React. The group cannot see a consumer write that leaves the
 * DOM unchanged: Lit's `?disabled` on an input the group already disabled. A
 * `.disabled` binding does change it.
 *
 * The slotted `<input>`'s placeholder is painted with `::slotted(input)::placeholder`
 * (`comp.inputGroup.text.placeholder`, or `text.disabled` when the input is
 * disabled, by itself or by the group). WebKit supports `::placeholder` after
 * `::slotted()` only since February 2026 (WebKit commit 64c77be, bug 308321), so
 * Safari releases built before it, Safari 18 included, ignore the rule. There the
 * group adds equivalent rules to the document or shadow root it is rendered in
 * (GHD-112); other browsers get no extra styles. Those rules reach an `<input>` that
 * is a child of the group, not one a wrapping component forwards through a `<slot>`.
 */
@customElement('gh-input-group')
export class GhInputGroup extends SketchyBase {
  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        display: block;
        /* Drives the sketch stroke (currentColor). */
        color: var(--comp-inputGroup-stroke-default);
      }

      :host(:focus-within) {
        color: var(--comp-inputGroup-stroke-focus);
      }

      :host([invalid]) {
        color: var(--comp-inputGroup-stroke-danger);
      }

      @media (forced-colors: active) {
        :host([invalid]) .sketch-stroke {
          ${invalidStroke}
        }
      }

      .group {
        position: relative;
        display: flex;
        align-items: center;
        gap: var(--comp-inputGroup-gap);
        box-sizing: border-box;
        padding: var(--comp-inputGroup-padding-vertical) var(--comp-inputGroup-padding-horizontal);
        background: var(--comp-inputGroup-bg-default);
        border-radius: var(--comp-inputGroup-radius);
        font-family: var(--sys-typography-body-fontFamily);
        font-size: var(--sys-typography-body-fontSize);
        font-weight: var(--sys-typography-body-fontWeight);
        line-height: var(--sys-typography-body-lineHeight);
        color: var(--comp-inputGroup-text-value);
      }

      :host([disabled]) .group {
        background: var(--comp-inputGroup-bg-disabled);
      }

      .body {
        position: relative;
        display: flex;
        align-items: center;
        gap: var(--comp-inputGroup-gap);
        flex: 1;
        min-width: 0;
      }

      /* A bare input placed in the group loses its own chrome — the group
         paints the box. */
      ::slotted(input) {
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        margin: 0;
        padding: 0;
        border: none;
        outline: none;
        background: transparent;
        color: var(--comp-inputGroup-text-value);
        font-family: inherit;
        font-size: inherit;
        font-weight: inherit;
        line-height: inherit;
      }

      /* Keyed on the input's own state, not the group's, so only an input that
         cannot be edited takes the disabled colour. */
      ::slotted(input:disabled) {
        color: var(--comp-inputGroup-text-disabled);
        cursor: not-allowed;
      }

      /* Placeholder is text: it uses its own token, which meets 4.5:1 (GHD-108). */
      ::slotted(input)::placeholder {
        color: var(--comp-inputGroup-text-placeholder);
        opacity: 1;
      }

      ::slotted(input:disabled)::placeholder {
        color: var(--comp-inputGroup-text-disabled);
        opacity: 1;
      }
    `,
  ];

  /** Disables the slotted `<input>` and mutes the surface. */
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Marks the group invalid, painting the danger stroke. */
  @property({ type: Boolean, reflect: true }) invalid = false;

  constructor() {
    super();
    new SlottedDisabledController(this, 'input');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!supportsSlottedPlaceholder()) {
      addLightStyles(this, 'gh-input-group', PLACEHOLDER_FALLBACK_STYLES);
    }
  }

  protected override sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    return roundedRectangle(0, 0, width, height, this.cornerRadius(width, height), options);
  }

  /** The rounded background is painted by `.group`; trace its rendered radius. */
  protected override get radiusSurface(): Element | null {
    return this.renderRoot.querySelector('.group');
  }

  protected override cornerRadiusFallback(): number {
    return toPx(tokens.comp.inputGroup.radius);
  }

  protected override sketchParams(): SketchParams {
    return tokens.comp.inputGroup.sketch;
  }

  protected override render(): unknown {
    return html`<div class="group" part="group">
      ${this.renderSketch()}
      <div class="body">
        <slot></slot>
      </div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-input-group': GhInputGroup;
  }
}
