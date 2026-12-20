import { enabledIndexes, firstEnabled, lastEnabled, stepWrapped } from '@ghds/core';
import { css, html, LitElement } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { uniqueId } from '../unique-id.js';
import type { GhTab } from './tab.js';
import './tab.js';

/** One tab and its panel content. */
export interface GhTabItem {
  value: string;
  label: string;
  /** Panel text. For rich content, render your own panel and use the events. */
  content?: string;
  disabled?: boolean;
}

/**
 * `<gh-tabs>` — a hand-drawn tabbed interface (WAI-ARIA Tabs pattern).
 *
 * Renders a `role="tablist"` of `<gh-tab>` buttons driving `role="tabpanel"`
 * regions. Arrow / Home / End move between and activate tabs via roving
 * tabindex. Dispatches a `value-change` `CustomEvent<string>` on selection.
 */
@customElement('gh-tabs')
export class GhTabs extends LitElement {
  static override styles = css`
    :host {
      display: block;
    }

    .tablist {
      display: flex;
      flex-wrap: wrap;
      gap: var(--comp-tabs-gap);
    }

    .panel {
      margin-top: var(--sys-spacing-md);
      font-family: var(--sys-typography-body-fontFamily);
      font-size: var(--sys-typography-body-fontSize);
      line-height: var(--sys-typography-body-lineHeight);
      color: var(--sys-color-text-primary);
    }
  `;

  /** The tabs and their panels. */
  @property({ attribute: false }) items: GhTabItem[] = [];
  /** Controlled active value. */
  @property({ type: String }) value?: string;
  /** Accessible name for the tablist. */
  @property({ type: String }) label = '';

  @state() private internalValue?: string;

  private readonly uid = uniqueId('gh-tabs');

  private get current(): string | undefined {
    const requested = this.value ?? this.internalValue;
    if (requested !== undefined && this.items.some((i) => i.value === requested && !i.disabled)) {
      return requested;
    }
    // Fall back to the first enabled tab so the tablist stays reachable when the
    // first tab is disabled or `items` changed out from under a stale selection.
    return this.items.find((i) => !i.disabled)?.value ?? this.items[0]?.value;
  }

  private select(next: string): void {
    if (this.value === undefined) {
      this.internalValue = next;
    }
    this.dispatchEvent(
      new CustomEvent('value-change', { detail: next, bubbles: true, composed: true }),
    );
  }

  private readonly handleSelect = (event: Event): void => {
    this.select((event as CustomEvent<string>).detail);
  };

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    const positions = enabledIndexes(this.items);
    // Key navigation off the *focused* tab (not the selected one) so it advances
    // correctly even in controlled mode when `value` is not synced back.
    const tabEls = [...this.renderRoot.querySelectorAll('gh-tab')];
    const focusedIndex = tabEls.indexOf(this.shadowRoot?.activeElement as GhTab);
    const currentIndex =
      focusedIndex === -1
        ? this.items.findIndex((item) => item.value === this.current)
        : focusedIndex;
    if (!positions.includes(currentIndex)) {
      return;
    }
    let next: number | undefined;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = stepWrapped(positions, currentIndex, 1, 'stay');
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = stepWrapped(positions, currentIndex, -1, 'stay');
        break;
      case 'Home':
        next = firstEnabled(positions);
        break;
      case 'End':
        next = lastEnabled(positions);
        break;
      default:
        return;
    }
    event.preventDefault();
    const index = next ?? -1;
    const item = this.items[index];
    if (!item) {
      return;
    }
    this.select(item.value);
    this.updateComplete.then(() => {
      this.renderRoot.querySelectorAll('gh-tab')[index]?.focusTab();
    });
  };

  protected override render(): unknown {
    const current = this.current;
    return html`
      <div
        role="tablist"
        aria-label=${this.label}
        class="tablist"
        @keydown=${this.handleKeydown}
        @tab-select=${this.handleSelect}
      >
        ${this.items.map(
          (item) => html`<gh-tab
            .value=${item.value}
            .tabId=${`${this.uid}-tab-${item.value}`}
            .panelId=${`${this.uid}-panel-${item.value}`}
            ?selected=${item.value === current}
            ?disabled=${item.disabled ?? false}
            .tabbable=${item.value === current}
            >${item.label}</gh-tab
          >`,
        )}
      </div>
      ${this.items.map((item) => {
        const selected = item.value === current;
        return html`<div
          class="panel"
          role="tabpanel"
          id=${`${this.uid}-panel-${item.value}`}
          aria-labelledby=${`${this.uid}-tab-${item.value}`}
          tabindex="0"
          ?hidden=${!selected}
        >
          ${selected ? (item.content ?? '') : ''}
        </div>`;
      })}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-tabs': GhTabs;
  }
}
