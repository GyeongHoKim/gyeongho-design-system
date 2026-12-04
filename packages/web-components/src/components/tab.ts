import type { SketchDrawable, SketchOptions } from '@ghds/sketch-core';
import { rectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { css, html, nothing, type PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';

/**
 * `<gh-tab>` — one tab inside `<gh-tabs>`. Internal: not used standalone.
 * Draws a sketchy filled box when selected; dispatches `tab-select` (with its
 * `value`) on click, Enter or Space. The parent drives selection and roving tabindex.
 *
 * The host itself is the `role="tab"` element (as Shoelace's `sl-tab` is), not a
 * button in its shadow root: the host lives in `<gh-tabs>`' shadow root next to the
 * tab panels, so its `aria-controls` and the panel's `aria-labelledby` id references
 * resolve. From inside this element's own shadow root they could not (GHD-106).
 */
@customElement('gh-tab')
export class GhTab extends SketchyBase {
  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        display: inline-block;
        color: var(--comp-tabs-tab-stroke-selected);
        outline: none;
      }

      .tab {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        margin: 0;
        padding: var(--sys-spacing-xs) var(--sys-spacing-md);
        border: none;
        background: transparent;
        color: var(--comp-tabs-tab-text-default);
        font-family: var(--sys-typography-body-fontFamily);
        font-size: var(--sys-typography-body-fontSize);
        font-weight: var(--sys-typography-body-fontWeight);
        line-height: var(--sys-typography-body-lineHeight);
        cursor: pointer;
      }

      :host([selected]) .tab {
        color: var(--comp-tabs-tab-text-selected);
        font-weight: var(--sys-typography-label-fontWeight);
      }

      :host([disabled]) .tab {
        color: var(--comp-tabs-tab-text-disabled);
        cursor: not-allowed;
      }

      :host(:focus-visible) .tab {
        outline: var(--sys-border-width-thick) solid var(--sys-color-border-focus);
        outline-offset: var(--sys-spacing-xs);
      }

      .label {
        position: relative;
      }

      .sketch-fill {
        fill: var(--comp-tabs-tab-bg-selected);
        stroke: none;
      }
    `,
  ];

  /** Value emitted on selection. */
  @property({ type: String }) value = '';
  /** DOM id for the tab (referenced by the panel's aria-labelledby). */
  @property({ type: String }) tabId = '';
  /** DOM id of the controlled panel. */
  @property({ type: String }) panelId = '';
  /** Whether this tab is the active one. */
  @property({ type: Boolean, reflect: true }) selected = false;
  /** Disables the tab. */
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Roving tabindex: only the active tab is tabbable. */
  @property({ type: Boolean }) tabbable = false;

  /** Move DOM focus to this tab (called by the parent on arrow nav). */
  focusTab(): void {
    this.focus();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.handleClick);
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('keyup', this.handleKeyup);
    this.addEventListener('blur', this.handleBlur);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('click', this.handleClick);
    this.removeEventListener('keydown', this.handleKeydown);
    this.removeEventListener('keyup', this.handleKeyup);
    this.removeEventListener('blur', this.handleBlur);
    this.spacePressed = false;
    super.disconnectedCallback();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.setAttribute('role', 'tab');
    if (this.tabId) {
      this.id = this.tabId;
    } else {
      this.removeAttribute('id');
    }
    this.setAttribute('aria-selected', this.selected ? 'true' : 'false');
    if (this.panelId) {
      this.setAttribute('aria-controls', this.panelId);
    } else {
      this.removeAttribute('aria-controls');
    }
    if (this.disabled) {
      this.setAttribute('aria-disabled', 'true');
    } else {
      this.removeAttribute('aria-disabled');
    }
    // A disabled tab gets no tabindex at all: a negative one still takes focus
    // on click, and GhTabs' arrow keys ignore a focused tab outside the enabled
    // list. Without one the host is not focusable, like a disabled button.
    if (this.disabled) {
      this.removeAttribute('tabindex');
      this.spacePressed = false;
    } else {
      this.tabIndex = this.tabbable ? 0 : -1;
    }
  }

  private readonly handleClick = (): void => {
    if (!this.disabled) {
      this.dispatchEvent(
        new CustomEvent('tab-select', { detail: this.value, bubbles: true, composed: true }),
      );
    }
  };

  /** Whether Space went down on this tab and has not been released or abandoned. */
  private spacePressed = false;

  /**
   * Activate as a native button does: Enter on keydown, Space once on keyup.
   * Space's keydown is still cancelled so it does not scroll the page. A Space
   * release activates only the tab that received the press, so pressing Space
   * on one tab and releasing it after arrowing to another does not activate
   * the second tab.
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    // An ancestor that cancels the key (say, in a capture listener) cancels the
    // activation too, as it would a native button's.
    if (event.defaultPrevented) {
      if (event.key === ' ') {
        this.spacePressed = false;
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.handleClick();
    } else if (event.key === ' ') {
      event.preventDefault();
      // Only a fresh press arms the tab: a held Space repeating after focus
      // arrives here from another tab is not a press on this one.
      if (!event.repeat) {
        this.spacePressed = true;
      }
    }
  };

  private readonly handleKeyup = (event: KeyboardEvent): void => {
    if (event.key === ' ') {
      const canceled = event.defaultPrevented;
      event.preventDefault();
      if (canceled) {
        this.spacePressed = false;
      } else if (this.spacePressed) {
        this.spacePressed = false;
        this.handleClick();
      }
    }
  };

  private readonly handleBlur = (): void => {
    this.spacePressed = false;
  };

  protected override sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    return rectangle(0, 0, width, height, options);
  }

  protected override sketchParams(): SketchParams {
    return {
      roughness: tokens.comp.tabs.sketch.roughness,
      bowing: tokens.comp.tabs.sketch.bowing,
      fillStyle: 'solid',
    };
  }

  protected override render(): unknown {
    return html`<div class="tab" part="tab">
      ${this.selected ? this.renderSketch() : nothing}
      <span class="label"><slot></slot></span>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-tab': GhTab;
  }
}
