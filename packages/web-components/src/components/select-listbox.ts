import type { SketchDrawable, SketchOptions } from '@ghds/sketch-core';
import { roundedRectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { syncOwnedAttribute } from '../owned-attributes.js';
import {
  type GhSelectOption,
  getSelectOptionId,
  renderSelectOptions,
  selectOptionStyles,
} from '../select-options.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';
import { toPx } from '../units.js';

export { type GhSelectOption, getSelectOptionId };

/**
 * `<gh-select-listbox>` — the floating panel for `<gh-select>`.
 *
 * **Internal — not intended for standalone use.** It is nested directly inside
 * `gh-select`'s own shadow-DOM template (not slotted, not reparented) and
 * positioned by its parent, which owns the trigger+panel relationship and
 * calls `@floating-ui/dom`'s `computePosition()`/`autoUpdate()` on it. It is
 * its own `SketchyBase` instance (own measured box, seed, `ResizeObserver`)
 * because the trigger and the panel are two visually-independent surfaces —
 * a sketch instance cannot span two shadow roots.
 *
 * `gh-select` and `gh-combobox` render the listbox themselves and put it in the
 * `listbox` slot, and this element is then only the box around it. The trigger
 * names the highlighted option with `aria-activedescendant`, and browsers ignore
 * a reference into another shadow root (GHD-127). Without a slotted listbox,
 * this element is the listbox and renders its own `options`.
 */
@customElement('gh-select-listbox')
export class GhSelectListbox extends SketchyBase {
  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        display: none;
        color: var(--comp-select-panel-stroke);
      }

      :host([open]) {
        display: block;
      }

      .content {
        position: relative;
        box-sizing: border-box;
        background: var(--comp-select-panel-bg);
        border-radius: var(--comp-select-panel-radius);
        box-shadow: var(--comp-select-panel-shadow);
        padding: var(--comp-select-panel-padding);
        display: flex;
        flex-direction: column;
        gap: var(--comp-select-panel-gap);
        /* The owner limits the host to the space left in the window (GHD-129). */
        max-height: inherit;
        overflow-y: auto;
      }
    `,
    selectOptionStyles,
    // Only for the rows of a list used on its own. The fields highlight the row the
    // pointer moves to, so a second, hovered row would not be the one Enter chooses.
    css`
      .option:hover:not([data-selected], [data-disabled]) {
        background: var(--comp-select-option-bg-highlighted);
      }

      .option[data-selected]:hover {
        background: var(--comp-select-option-bg-selectedHover);
      }
    `,
  ];

  /** Whether the panel is visible. Reflected so `:host([open])` shows it. */
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ type: Array }) options: GhSelectOption[] = [];
  @property({ type: String }) value = '';
  @property({ type: String }) highlightedValue = '';
  /** Id prefix shared with the trigger, so option ids match `aria-activedescendant`. */
  @property({ type: String }) hostId = '';
  @property({ type: String }) listboxLabel = '';

  // The listbox role and name are host *attributes*, not `ElementInternals`
  // defaults: the options' composed parent must expose `role="listbox"` to every
  // consumer of the DOM, and axe-core (which gates the Storybook tests) does not
  // read ElementInternals ARIA (GHD-106). The element is also exported on its
  // own, so an `aria-label` an author set is kept: only a label this element
  // wrote from `listboxLabel` is replaced or removed.
  protected override updated(): void {
    const isListbox = !this.hasSlottedListbox;
    if (isListbox) {
      this.setAttribute('role', 'listbox');
    } else {
      this.removeAttribute('role');
    }
    syncOwnedAttribute(this, this, 'aria-label', isListbox ? this.listboxLabel : '');
  }

  /** Whether the owner put its own listbox in this box. */
  private get hasSlottedListbox(): boolean {
    return this.querySelector(':scope > [slot="listbox"]') !== null;
  }

  protected override sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    return roundedRectangle(0, 0, width, height, this.cornerRadius(width, height), options);
  }

  /** The rounded background is painted by `.content`; trace its rendered radius. */
  protected override get radiusSurface(): Element | null {
    return this.renderRoot.querySelector('.content');
  }

  protected override cornerRadiusFallback(): number {
    return toPx(tokens.comp.select.panel.radius);
  }

  // Picked by hand: comp.select.sketch also holds an elevation, which this
  // panel does not draw.
  protected override sketchParams(): SketchParams {
    return {
      roughness: tokens.comp.select.sketch.roughness,
      bowing: tokens.comp.select.sketch.bowing,
    };
  }

  protected override render(): unknown {
    return html`<div class="content" part="content">
      ${this.renderSketch()}
      <slot name="listbox" @slotchange=${() => this.requestUpdate()}>
        ${this.hasSlottedListbox ? nothing : renderSelectOptions(this)}
      </slot>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-select-listbox': GhSelectListbox;
  }
}
