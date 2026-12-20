import { paginationRange } from '@ghds/core';
import { css, html, LitElement } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import './icon.js';
import './pagination-item.js';

export { paginationRange };

/**
 * `<gh-pagination>` — a hand-drawn pager.
 *
 * Renders Previous/Next controls around a list of sketchy page buttons
 * (`<gh-pagination-item>`), collapsing large ranges with an ellipsis. The
 * current page is filled and `aria-current="page"`. Activating a control
 * dispatches a `page-change` `CustomEvent<number>`.
 */
@customElement('gh-pagination')
export class GhPagination extends LitElement {
  static override styles = css`
    :host {
      display: block;
    }

    ul {
      display: flex;
      align-items: center;
      gap: var(--comp-pagination-gap);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .ellipsis {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: var(--comp-pagination-size);
      height: var(--comp-pagination-size);
      color: var(--comp-pagination-item-text-default);
      font-family: var(--sys-typography-body-fontFamily);
      font-size: var(--sys-typography-body-fontSize);
    }
  `;

  /** Total number of pages. */
  @property({ type: Number }) count = 1;
  /** Current page (1-based). */
  @property({ type: Number }) page = 1;
  /** Pages shown on each side of the current page. */
  @property({ type: Number }) siblingCount = 1;
  /** Accessible name for the nav landmark. */
  @property({ type: String }) label = 'Pagination';

  private go(next: number): void {
    if (next >= 1 && next <= this.count && next !== this.page) {
      this.dispatchEvent(
        new CustomEvent('page-change', { detail: next, bubbles: true, composed: true }),
      );
    }
  }

  protected override render(): unknown {
    const items = paginationRange(this.count, this.page, this.siblingCount);
    return html`<nav aria-label=${this.label}>
      <ul>
        <li>
          <gh-pagination-item
            label="Previous page"
            ?disabled=${this.page <= 1}
            @click=${() => this.go(this.page - 1)}
          >
            <gh-icon name="chevron-left" size="sm"></gh-icon>
          </gh-pagination-item>
        </li>
        ${items.map((item) =>
          item === 'ellipsis'
            ? html`<li><span class="ellipsis" aria-hidden="true">…</span></li>`
            : html`<li>
                <gh-pagination-item
                  label=${`Page ${item}`}
                  ?selected=${item === this.page}
                  @click=${() => this.go(item)}
                  >${item}</gh-pagination-item
                >
              </li>`,
        )}
        <li>
          <gh-pagination-item
            label="Next page"
            ?disabled=${this.page >= this.count}
            @click=${() => this.go(this.page + 1)}
          >
            <gh-icon name="chevron-right" size="sm"></gh-icon>
          </gh-pagination-item>
        </li>
      </ul>
    </nav>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-pagination': GhPagination;
  }
}
