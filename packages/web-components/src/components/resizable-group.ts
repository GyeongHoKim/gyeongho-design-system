import { initialPanelSizes, panelBounds, resizePair } from '@ghds/core';
import { css, html, LitElement, type PropertyValues } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';
import {
  type GhResizableDirection,
  GhResizableHandle,
  HANDLE_KEY_EVENT,
  HANDLE_POINTERDOWN_EVENT,
  type PointerDownDetail,
  type ResizeKeyDetail,
} from './resizable-handle.js';
import { GhResizablePanel } from './resizable-panel.js';
import './resizable-handle.js';
import './resizable-panel.js';

/**
 * `<gh-resizable-group>` — a hand-drawn resizable split view built on pointer
 * events, with no third-party engine.
 *
 * Lay out `<gh-resizable-panel>`s separated by `<gh-resizable-handle>`s in the
 * default slot; dragging a handle (or focusing it and pressing the arrow keys)
 * redistributes space between its two neighbours while keeping their combined
 * size constant, clamped to each panel's `minSize`/`maxSize`. Sizes are
 * percentages of the group and panels are laid out with `flex-basis`.
 */
@customElement('gh-resizable-group')
export class GhResizableGroup extends LitElement {
  static override styles = css`
    :host {
      display: block;
    }

    .group {
      display: flex;
      width: 100%;
      height: 100%;
      box-sizing: border-box;
    }

    :host([direction='vertical']) .group {
      flex-direction: column;
    }

    :host(:not([direction='vertical'])) .group {
      flex-direction: row;
    }
  `;

  /** Axis the panels are laid out and resized along. Defaults to `'horizontal'`. */
  @property({ type: String, reflect: true }) direction: GhResizableDirection = 'horizontal';

  @query('.group') private groupEl!: HTMLDivElement;

  private sizes: number[] = [];
  private readonly handleBefore = new Map<GhResizableHandle, number>();
  /** Set while a drag is in progress. */
  private endDrag?: () => void;

  private get horizontal(): boolean {
    return this.direction !== 'vertical';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener(HANDLE_POINTERDOWN_EVENT, this.handlePointerDown);
    this.addEventListener(HANDLE_KEY_EVENT, this.handleResizeKey);
  }

  override disconnectedCallback(): void {
    this.removeEventListener(HANDLE_POINTERDOWN_EVENT, this.handlePointerDown);
    this.removeEventListener(HANDLE_KEY_EVENT, this.handleResizeKey);
    // A drag in progress would otherwise leave text selection off for the whole page.
    this.endDrag?.();
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.layout();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('direction')) {
      this.layout();
    }
  }

  /** The slotted panels and handles in DOM order. */
  private get items(): HTMLElement[] {
    const slot = this.shadowRoot?.querySelector('slot');
    return (slot?.assignedElements({ flatten: true }) ?? []).filter(
      (node): node is HTMLElement => node instanceof HTMLElement,
    );
  }

  private get panels(): GhResizablePanel[] {
    return this.items.filter((item): item is GhResizablePanel => item instanceof GhResizablePanel);
  }

  private readonly layout = (): void => {
    const items = this.items;
    const panels = this.panels;
    if (panels.length === 0) {
      return;
    }
    if (this.sizes.length !== panels.length) {
      this.sizes = initialPanelSizes(panels.map((panel) => panel.defaultSize));
    }
    this.apply(items);
  };

  private apply(items: HTMLElement[]): void {
    this.handleBefore.clear();
    let cursor = 0;
    for (const item of items) {
      if (item instanceof GhResizablePanel) {
        item.style.flexGrow = '0';
        item.style.flexShrink = '0';
        item.style.flexBasis = `${this.sizes[cursor]}%`;
        cursor += 1;
      } else if (item instanceof GhResizableHandle) {
        const before = cursor - 1;
        item.direction = this.direction;
        if (before >= 0) {
          item.valueNow = this.sizes[before];
          this.handleBefore.set(item, before);
        }
      }
    }
  }

  private resize(before: number, startSizes: number[], deltaPct: number): void {
    const bounds = this.panels.map((panel) => panelBounds(panel));
    const next = resizePair(startSizes, before, deltaPct, bounds);
    if (next) {
      this.sizes = next;
      this.apply(this.items);
    }
  }

  private readonly handlePointerDown = (event: CustomEvent<PointerDownDetail>): void => {
    const handle = event.target as GhResizableHandle;
    const before = this.handleBefore.get(handle);
    if (before === undefined) {
      return;
    }
    const group = this.groupEl;
    if (!group) {
      return;
    }
    const extent = this.horizontal ? group.clientWidth : group.clientHeight;
    const startPos = this.horizontal ? event.detail.clientX : event.detail.clientY;
    // A second pointer can press a handle before the first one lets go.
    this.endDrag?.();
    const startSizes = [...this.sizes];
    const onMove = (moveEvent: PointerEvent): void => {
      const pos = this.horizontal ? moveEvent.clientX : moveEvent.clientY;
      const deltaPct = extent > 0 ? ((pos - startPos) / extent) * 100 : 0;
      this.resize(before, startSizes, deltaPct);
    };
    const previousUserSelect = document.body.style.userSelect;
    const endDrag = (): void => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      document.body.style.userSelect = previousUserSelect;
      this.endDrag = undefined;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    document.body.style.userSelect = 'none';
    this.endDrag = endDrag;
  };

  private readonly handleResizeKey = (event: CustomEvent<ResizeKeyDetail>): void => {
    const handle = event.target as GhResizableHandle;
    const before = this.handleBefore.get(handle);
    if (before === undefined) {
      return;
    }
    this.resize(before, this.sizes, event.detail.delta);
  };

  protected override render(): unknown {
    return html`<div class="group" part="group">
      <slot @slotchange=${this.layout}></slot>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-resizable-group': GhResizableGroup;
  }
}
