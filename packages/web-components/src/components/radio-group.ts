import { css, html, LitElement } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { SlottedDisabledController } from '../slotted-disabled.js';
import type { GhRadio } from './radio.js';

// Matched by tag name: importing GhRadio as a value would register gh-radio
// in every bundle that only uses the group.
function isCheckedRadio(node: unknown): node is GhRadio {
  return node instanceof HTMLElement && node.tagName === 'GH-RADIO' && (node as GhRadio).checked;
}

/**
 * `<gh-radio-group>` keeps one `<gh-radio>` per `name` checked inside it. The
 * platform gives form-associated custom elements no radio grouping, so the
 * group unchecks the others itself. A click reaches it as a bubbling `change`
 * event; setting `checked` in code fires no event, so a `MutationObserver` on
 * the reflected `checked` attribute covers that case. The group does not pass
 * `name` down to its radios: repeat it on each `<gh-radio>`.
 */
@customElement('gh-radio-group')
export class GhRadioGroup extends LitElement {
  static override styles = css`
    fieldset {
      border: none;
      margin: 0;
      padding: 0;
    }

    .list {
      display: flex;
      flex-direction: column;
      gap: var(--sys-spacing-sm);
    }

    :host([layout='row']) .list {
      flex-direction: row;
    }
  `;

  /** Accessible name for the group, rendered as the `<legend>`. */
  @property({ type: String }) label = '';
  /** Direction to stack slotted radios. */
  @property({ type: String, reflect: true }) layout: 'row' | 'column' = 'column';
  /**
   * Disables every `<gh-radio>` slotted directly into the group. Enabling the
   * group again leaves a `disabled` the consumer set on a radio in place.
   */
  @property({ type: Boolean, reflect: true }) disabled = false;

  private readonly internals: ElementInternals = this.attachInternals();

  constructor() {
    super();
    new SlottedDisabledController(this, 'gh-radio');
  }

  private readonly handleRadioChange = (event: Event): void => {
    if (isCheckedRadio(event.target)) {
      this.uncheckSiblings(event.target);
    }
  };

  // Catches `checked` being set programmatically (property or attribute),
  // which reflects the attribute but never dispatches a `change` event.
  private readonly observer = new MutationObserver((mutations) => {
    for (const { target } of mutations) {
      if (isCheckedRadio(target)) {
        this.uncheckSiblings(target);
      }
    }
  });

  private uncheckSiblings(target: GhRadio): void {
    for (const radio of this.querySelectorAll<GhRadio>('gh-radio')) {
      if (radio !== target && radio.name === target.name) {
        radio.checked = false;
      }
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('change', this.handleRadioChange);
    this.observer.observe(this, { attributes: true, attributeFilter: ['checked'], subtree: true });
    this.internals.role = 'radiogroup';
  }

  override disconnectedCallback(): void {
    this.removeEventListener('change', this.handleRadioChange);
    this.observer.disconnect();
    super.disconnectedCallback();
  }

  protected override updated(): void {
    this.internals.ariaLabel = this.label || null;
  }

  protected override render(): unknown {
    return html`<fieldset ?disabled=${this.disabled}>
      ${this.label ? html`<legend>${this.label}</legend>` : null}
      <div class="list"><slot></slot></div>
    </fieldset>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-radio-group': GhRadioGroup;
  }
}
