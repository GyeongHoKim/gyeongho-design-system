import { enabledIndexes, stepWrapped } from '@ghds/core';
import { css, html, LitElement } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';
import type { GhMenu, GhMenuItem } from './menu.js';
import './menu.js';

export type { GhMenuItem };

/** One top-level menubar entry with its own dropdown. */
export interface GhMenubarMenu {
  label: string;
  items: GhMenuItem[];
  disabled?: boolean;
}

/** Detail of the `menu-select` event: which menu, which item. */
export interface GhMenubarSelectDetail {
  menu: string;
  value: string;
}

/**
 * `<gh-menubar>` — a hand-drawn application menu bar.
 *
 * Renders a `role="menubar"` row of `<gh-menu>` dropdowns (reused). Arrow
 * Left/Right roves focus between the top-level triggers. Re-emits child menu
 * selections as a `menu-select` `CustomEvent<GhMenubarSelectDetail>`. Styled
 * by the `comp.menubar.*` and `comp.menu.*` tokens.
 */
@customElement('gh-menubar')
export class GhMenubar extends LitElement {
  static override styles = css`
    :host {
      display: inline-block;
      color: var(--comp-menubar-text);
    }

    .bar {
      display: inline-flex;
      align-items: center;
      gap: var(--comp-menubar-padding);
      box-sizing: border-box;
      padding: var(--comp-menubar-padding);
    }
  `;

  /** The top-level menus. */
  @property({ attribute: false }) menus: GhMenubarMenu[] = [];
  /** Accessible label for the menubar. */
  @property({ type: String }) label = '';

  @query('.bar') private barEl?: HTMLElement;

  private readonly internals: ElementInternals = this.attachInternals();

  protected override updated(): void {
    this.internals.role = 'menubar';
    this.internals.ariaLabel = this.label || null;
  }

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    const menus = [...(this.barEl?.querySelectorAll('gh-menu') ?? [])];
    const current = menus.indexOf(this.shadowRoot?.activeElement as GhMenu);
    if (current === -1) {
      return;
    }
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const next = stepWrapped(enabledIndexes(menus), current, direction, 'fromEnds');
    if (next !== undefined) {
      menus[next]?.focus();
    }
  };

  private readonly onSelect =
    (menu: string) =>
    (event: Event): void => {
      event.stopPropagation();
      this.dispatchEvent(
        new CustomEvent<GhMenubarSelectDetail>('menu-select', {
          detail: { menu, value: (event as CustomEvent<string>).detail },
          bubbles: true,
          composed: true,
        }),
      );
    };

  protected override render(): unknown {
    return html`<div class="bar" @keydown=${this.onKeydown}>
      ${this.menus.map(
        (menu) => html`<gh-menu
          .items=${menu.items}
          .label=${menu.label}
          ?disabled=${menu.disabled ?? false}
          @select=${this.onSelect(menu.label)}
        ></gh-menu>`,
      )}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-menubar': GhMenubar;
  }
}
