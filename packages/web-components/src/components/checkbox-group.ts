import { css, html, LitElement } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { SlottedDisabledController } from '../slotted-disabled.js';

/**
 * `<gh-checkbox-group>` lays out slotted `<gh-checkbox>` elements under a
 * `<fieldset>` and `<legend>`, which name the group. Each checkbox keeps its own
 * `checked`, `name` and `value`; the group shares no selection state.
 */
@customElement('gh-checkbox-group')
export class GhCheckboxGroup extends LitElement {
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
  /** Direction to stack slotted checkboxes. */
  @property({ type: String, reflect: true }) layout: 'row' | 'column' = 'column';
  /**
   * Disables every `<gh-checkbox>` slotted directly into the group. Enabling the
   * group again leaves a `disabled` the consumer set on a checkbox in place.
   */
  @property({ type: Boolean, reflect: true }) disabled = false;

  constructor() {
    super();
    new SlottedDisabledController(this, 'gh-checkbox');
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
    'gh-checkbox-group': GhCheckboxGroup;
  }
}
