import { tokens } from '@ghds/tokens';
import { css, html, nothing } from 'lit';
import { customElement } from 'lit/decorators.js';
import { SketchyDialog } from '../dialog.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';

/**
 * `<gh-drawer>` — a hand-drawn bottom-anchored drawer.
 *
 * Built on the native `<dialog>` (`showModal()`) like `gh-modal`, anchored to
 * the bottom edge with a grabber handle. The panel is a sketchy, solid box
 * (`@ghds/sketch-core`). Reflects `open`, dispatches a `close` `CustomEvent` on
 * Escape / backdrop click. Colours and sketch parameters come from
 * `@ghds/tokens` (`comp.drawer.*`).
 */
@customElement('gh-drawer')
export class GhDrawer extends SketchyDialog {
  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        color: var(--comp-drawer-stroke);
      }

      dialog {
        position: fixed;
        inset: auto 0 0 0;
        box-sizing: border-box;
        width: 100%;
        max-height: 85vh;
        margin: 0 auto;
        padding: var(--comp-drawer-padding);
        border: none;
        background: transparent;
        color: var(--sys-color-text-primary);
        overflow: visible;
        font-family: var(--sys-typography-body-fontFamily);
        font-size: var(--sys-typography-body-fontSize);
        line-height: var(--sys-typography-body-lineHeight);
      }

      dialog::backdrop {
        background: var(--comp-drawer-scrim);
      }

      .handle {
        position: relative;
        width: var(--sys-spacing-xl);
        height: var(--sys-spacing-xs);
        margin: 0 auto var(--sys-spacing-md);
        border-radius: var(--sys-radius-pill, var(--sys-radius-lg));
        background: var(--comp-drawer-stroke);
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
        fill: var(--comp-drawer-bg);
        stroke: none;
      }
    `,
  ];

  protected override sketchParams(): SketchParams {
    return { ...tokens.comp.drawer.sketch, fillStyle: 'solid' };
  }

  protected override render(): unknown {
    return html`<dialog
      aria-label=${this.heading ? nothing : this.label || nothing}
      aria-labelledby=${this.heading ? this.titleId : nothing}
      @cancel=${this.onCancel}
      @click=${this.onDialogClick}
    >
      ${this.renderSketch()}
      <div class="handle" aria-hidden="true"></div>
      ${this.renderTitle()}
      <div class="body"><slot></slot></div>
    </dialog>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-drawer': GhDrawer;
  }
}
