import { tokens } from '@ghds/tokens';
import { css, html, nothing } from 'lit';
import { customElement } from 'lit/decorators.js';
import { SketchyDialog } from '../dialog.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';

/**
 * `<gh-modal>` — a hand-drawn modal dialog.
 *
 * Built on the native `<dialog>` element (`showModal()`), which provides focus
 * trapping, focus restoration, the top layer, and Escape-to-close for free; the
 * `::backdrop` is styled as the token scrim and the panel is a sketchy box
 * (`@ghds/sketch-core`). Reflects `open` and dispatches a `close` `CustomEvent`
 * on Escape / backdrop click / dialog close. Colours and sketch parameters come
 * from `@ghds/tokens` (`comp.modal.*`).
 */
@customElement('gh-modal')
export class GhModal extends SketchyDialog {
  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        color: var(--comp-modal-panel-stroke);
      }

      dialog {
        position: relative;
        box-sizing: border-box;
        max-width: 32rem;
        width: 100%;
        padding: var(--comp-modal-panel-padding);
        border: none;
        background: transparent;
        color: var(--comp-modal-text-body);
        overflow: visible;
        font-family: var(--sys-typography-body-fontFamily);
        font-size: var(--sys-typography-body-fontSize);
        line-height: var(--sys-typography-body-lineHeight);
      }

      dialog::backdrop {
        background: var(--comp-modal-scrim-color);
        opacity: var(--comp-modal-scrim-opacity);
      }

      .title {
        position: relative;
        margin: 0 0 var(--comp-modal-panel-gap);
        color: var(--comp-modal-text-title);
        font-family: var(--sys-typography-title-fontFamily);
        font-size: var(--sys-typography-title-fontSize);
        font-weight: var(--sys-typography-title-fontWeight);
        line-height: var(--sys-typography-title-lineHeight);
      }

      .body {
        position: relative;
      }

      .sketch-fill {
        fill: var(--comp-modal-panel-bg);
        stroke: none;
      }
    `,
  ];

  protected override sketchParams(): SketchParams {
    return { ...tokens.comp.modal.sketch, fillStyle: 'solid' };
  }

  protected override render(): unknown {
    return html`<dialog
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
    'gh-modal': GhModal;
  }
}
