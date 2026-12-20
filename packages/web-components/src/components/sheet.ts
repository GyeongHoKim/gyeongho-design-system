import { tokens } from '@ghds/tokens';
import { css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { SketchyDialog } from '../dialog.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';

export type GhSheetSide = 'left' | 'right' | 'top' | 'bottom';

/**
 * `<gh-sheet>` — a hand-drawn edge-anchored panel.
 *
 * Built on the native `<dialog>` (`showModal()`) like `gh-modal` for free focus
 * trapping, top layer and Escape-to-close, but anchored to an edge via the
 * `side` attribute (default `right`). The panel is a sketchy, solid box
 * (`@ghds/sketch-core`). Reflects `open`, dispatches a `close` `CustomEvent` on
 * Escape / backdrop click. Colours and sketch parameters come from
 * `@ghds/tokens` (`comp.sheet.*`).
 */
@customElement('gh-sheet')
export class GhSheet extends SketchyDialog {
  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        color: var(--comp-sheet-stroke);
      }

      dialog {
        position: fixed;
        box-sizing: border-box;
        margin: 0;
        padding: var(--comp-sheet-padding);
        border: none;
        background: transparent;
        color: var(--sys-color-text-primary);
        overflow: visible;
        font-family: var(--sys-typography-body-fontFamily);
        font-size: var(--sys-typography-body-fontSize);
        line-height: var(--sys-typography-body-lineHeight);
      }

      dialog[data-side='right'] {
        inset: 0 0 0 auto;
        height: 100%;
        width: min(24rem, 100%);
      }

      dialog[data-side='left'] {
        inset: 0 auto 0 0;
        height: 100%;
        width: min(24rem, 100%);
      }

      dialog[data-side='top'] {
        inset: 0 0 auto 0;
        width: 100%;
        max-height: 80vh;
      }

      dialog[data-side='bottom'] {
        inset: auto 0 0 0;
        width: 100%;
        max-height: 80vh;
      }

      dialog::backdrop {
        background: var(--comp-sheet-scrim);
      }

      .title {
        position: relative;
        margin: 0 0 var(--sys-spacing-md);
        color: var(--sys-color-text-primary);
        font-family: var(--sys-typography-title-fontFamily);
        font-size: var(--sys-typography-title-fontSize);
        font-weight: var(--sys-typography-title-fontWeight);
        line-height: var(--sys-typography-title-lineHeight);
      }

      .body {
        position: relative;
      }

      .sketch-fill {
        fill: var(--comp-sheet-bg);
        stroke: none;
      }
    `,
  ];

  /** Edge the sheet is anchored to. */
  @property({ type: String, reflect: true }) side: GhSheetSide = 'right';

  protected override sketchParams(): SketchParams {
    return { ...tokens.comp.sheet.sketch, fillStyle: 'solid' };
  }

  protected override render(): unknown {
    return html`<dialog
      data-side=${this.side}
      aria-label=${this.heading ? nothing : this.label || nothing}
      aria-labelledby=${this.heading ? this.titleId : nothing}
      @cancel=${this.onCancel}
      @click=${this.onDialogClick}
    >
      ${this.renderSketch()}
      ${this.renderTitle()}
      <div class="body"><slot></slot></div>
    </dialog>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-sheet': GhSheet;
  }
}
