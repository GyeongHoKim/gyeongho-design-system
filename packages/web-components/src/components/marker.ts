import type { SketchDrawable, SketchOptions } from '@ghds/sketch-core';
import { rectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { css, html, svg } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';

/** One line box of the inline host, relative to the highlight layer. */
interface LineBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function sameLines(a: readonly LineBox[], b: readonly LineBox[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (l, i) =>
        l.x === b[i]?.x && l.y === b[i]?.y && l.width === b[i]?.width && l.height === b[i]?.height,
    )
  );
}

/** Highlight tone of a `<gh-marker>`. */
export type GhMarkerVariant = 'default' | 'success' | 'info' | 'danger';

/**
 * `<gh-marker>` — a hand-drawn highlighter.
 *
 * Wraps inline slotted text in a semantic `<mark>` and paints a sketchy hachure
 * scribble (`@ghds/sketch-core`) behind each line of it — a fill with no hard
 * box — so the words stay readable through the highlight, including text that
 * wraps across lines. The highlight colour comes from
 * `comp.marker.color.<variant>`; the text colour is inherited, never set.
 */
@customElement('gh-marker')
export class GhMarker extends SketchyBase {
  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        display: inline;
        position: relative;
        /* A little horizontal breathing room so the scribble overshoots the glyphs. */
        padding: 0 var(--sys-spacing-xs);
        /* Paints the hachure fill lines; text colour stays inherited. */
        --ghds-sketch-fill-color: var(--comp-marker-color-default);
      }

      :host([variant='success']) {
        --ghds-sketch-fill-color: var(--comp-marker-color-success);
      }

      :host([variant='info']) {
        --ghds-sketch-fill-color: var(--comp-marker-color-info);
      }

      :host([variant='danger']) {
        --ghds-sketch-fill-color: var(--comp-marker-color-danger);
      }

      /*
       * The highlight layer sits at the host's top-left and overflows freely:
       * on wrapped text, later lines can start left of that origin. Its size
       * comes from the width/height attributes, not the inline host's box.
       */
      .sketch {
        inset: auto;
        left: 0;
        top: 0;
        width: auto;
        height: auto;
      }

      /* Highlighter strokes read thicker than a regular fill. */
      .sketch-fill {
        stroke-width: var(--sys-border-width-thick);
      }

      mark {
        position: relative;
        background: transparent;
        color: inherit;
      }
    `,
  ];

  /** Highlight colour. Defaults to `'default'` (a warm highlighter yellow). */
  @property({ type: String, reflect: true }) variant: GhMarkerVariant = 'default';

  /** Line boxes of the inline host, relative to the highlight layer's origin. */
  @state() private lines: readonly LineBox[] = [];
  private blockObserver?: ResizeObserver;
  private readonly remeasure = (): void => this.measure();

  override connectedCallback(): void {
    super.connectedCallback();
    // An inline host's own box never reports a resize; its block's does.
    const block = this.parentElement;
    if (block !== null && typeof ResizeObserver !== 'undefined') {
      this.blockObserver = new ResizeObserver(this.remeasure);
      this.blockObserver.observe(block);
    }
    document.fonts?.addEventListener?.('loadingdone', this.remeasure);
  }

  override disconnectedCallback(): void {
    this.blockObserver?.disconnect();
    this.blockObserver = undefined;
    document.fonts?.removeEventListener?.('loadingdone', this.remeasure);
    super.disconnectedCallback();
  }

  /**
   * Measure every line box of the inline host (`getClientRects()`, one rect per
   * line fragment) against the highlight layer's on-screen origin. Updates
   * state only when a rounded box changed, so reflow never re-rolls geometry.
   */
  override measure(): void {
    super.measure();
    const layer = this.renderRoot?.querySelector<SVGSVGElement>('svg.sketch');
    const origin = (layer ?? this).getBoundingClientRect();
    let rects = Array.from(this.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    if (rects.length === 0) {
      const box = this.getBoundingClientRect();
      rects = box.width > 0 && box.height > 0 ? [box] : [];
    }
    const next = rects.map((r) => ({
      x: Math.round(r.left - origin.left),
      y: Math.round(r.top - origin.top),
      width: Math.round(r.width),
      height: Math.round(r.height),
    }));
    if (!sameLines(this.lines, next)) {
      this.lines = next;
    }
  }

  /** A hachure-filled rectangle with the outline box stripped — fill only. */
  protected override sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    const drawable = rectangle(0, 0, width, height, options);
    return { ...drawable, strokePaths: [] };
  }

  protected override sketchParams(): SketchParams {
    return {
      roughness: tokens.comp.marker.sketch.roughness,
      bowing: tokens.comp.marker.sketch.bowing,
      fillStyle: 'hachure',
      hachureGap: tokens.sys.sketch.hachureGap,
      hachureAngle: tokens.sys.sketch.hachureAngle,
    };
  }

  /**
   * One outline-free hachure fill per line box; line `i` uses `seed + i`, so
   * the geometry stays deterministic per instance (GHD-45).
   */
  protected override renderSketch(): unknown {
    const params = this.sketchParams();
    const fills = this.lines.flatMap(
      (line, i) =>
        rectangle(line.x, line.y, line.width, line.height, {
          ...params,
          seed: (this.effectiveSeed + i) >>> 0,
        }).fillPaths,
    );
    const width = Math.max(0, ...this.lines.map((l) => l.x + l.width));
    const height = Math.max(0, ...this.lines.map((l) => l.y + l.height));
    return html`<svg
      class="sketch"
      part="sketch"
      width=${width}
      height=${height}
      aria-hidden="true"
      focusable="false"
    >
      ${fills.map((d) => svg`<path class="sketch-fill" d=${d}></path>`)}
    </svg>`;
  }

  protected override updated(): void {
    // Slotted text or the variant may have moved the line boxes.
    this.measure();
  }

  protected override render(): unknown {
    return html`${this.renderSketch()}<mark part="mark"><slot></slot></mark>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-marker': GhMarker;
  }
}
