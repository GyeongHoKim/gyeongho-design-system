import { forcedSeed, rectangle, type SketchDrawable, type SketchOptions } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { type CSSResultGroup, css, html, LitElement, nothing, svg } from 'lit';
import { property, state } from 'lit/decorators.js';

/**
 * Geometry-only sketch parameters a component may tune. The deterministic
 * {@link SketchOptions.seed} is owned by {@link SketchyBase} (fixed once per
 * instance), so subclasses never provide it here.
 */
export type SketchParams = Omit<SketchOptions, 'seed'>;

/**
 * Read an element's rendered top-left corner radius in CSS px, or `undefined`
 * when it is unavailable (detached, no layout engine — e.g. jsdom — or a value
 * that does not resolve to a length). A percentage resolves against the shorter
 * side, as for the single uniform radius the rounded-rectangle primitive draws.
 */
function computedRadius(el: Element | null, width: number, height: number): number | undefined {
  if (!el?.isConnected || typeof globalThis.getComputedStyle !== 'function') {
    return undefined;
  }
  // `border-top-left-radius` may be elliptical (`"8px 4px"`); trace the first.
  const value = (globalThis.getComputedStyle(el).borderTopLeftRadius ?? '').trim().split(/\s+/)[0];
  if (!value) {
    return undefined;
  }
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n)) {
    return undefined;
  }
  return value.endsWith('%') ? (n / 100) * Math.min(width, height) : n;
}

/**
 * Live instances, re-measured when the document root's `style` / `class` /
 * theme attributes change. A root-level custom-property override (e.g.
 * `--sys-radius-md`) restyles the background without resizing anything, so this
 * is what lets the outline radius follow it.
 */
const rootWatched = new Set<SketchyBase>();
let rootObserver: MutationObserver | undefined;

function watchRoot(el: SketchyBase): void {
  rootWatched.add(el);
  if (rootObserver || typeof MutationObserver === 'undefined' || typeof document === 'undefined') {
    return;
  }
  rootObserver = new MutationObserver(() => {
    for (const watched of rootWatched) {
      watched.measure();
    }
  });
  rootObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['style', 'class', 'data-theme'],
  });
}

function unwatchRoot(el: SketchyBase): void {
  rootWatched.delete(el);
  if (rootWatched.size === 0) {
    rootObserver?.disconnect();
    rootObserver = undefined;
  }
}

/**
 * Abstract Lit base for every hand-drawn GHDS web component.
 *
 * Responsibilities:
 * - Measures a frame element via `ResizeObserver` (+ a `getBoundingClientRect`
 *   fallback) and exposes the rounded size as reactive state. The frame defaults
 *   to the host; components whose drawn box is a sub-region (e.g. an input with a
 *   separate label) override {@link frame}.
 * - Owns a deterministic `seed`, fixed **once** per instance so re-renders
 *   (hover/focus/state changes) never make the sketch shimmer; the geometry is
 *   a pure function of size, radius and seed.
 * - Rounded components trace the surface's *rendered* corner radius
 *   ({@link cornerRadius}), so consumer `--sys-*` / `--comp-*` radius overrides
 *   reshape the outline together with the background. The radius is re-read on
 *   every render, on resize, and when the document root's theme attributes
 *   change.
 * - Calls `@ghds/sketch-core` (color-agnostic, returns SVG path `d` strings) and
 *   injects the result into an `<svg>` overlay in the shadow DOM.
 *
 * Styling is token-driven: strokes paint with `currentColor`, and `color` plus
 * every other design value resolves from `@ghds/tokens` CSS custom properties,
 * which inherit through the shadow boundary. Nothing here hardcodes a design
 * value, and this module imports no framework other than Lit.
 */
export abstract class SketchyBase extends LitElement {
  /**
   * Shared overlay styles. Subclasses spread this into their own `static styles`.
   * The `<svg>` covers its nearest positioned ancestor (the component's frame
   * container) and never intercepts pointer events. `stroke-width` and all colors
   * come from inherited token custom properties.
   */
  static readonly sketchStyles: CSSResultGroup = css`
    :host {
      box-sizing: border-box;
    }

    .sketch {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: visible;
      pointer-events: none;
      color: inherit;
    }

    .sketch-stroke {
      fill: none;
      stroke: currentColor;
      stroke-width: var(--sys-border-width-default);
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .sketch-fill {
      fill: none;
      stroke: var(--ghds-sketch-fill-color, currentColor);
      stroke-width: var(--sys-border-width-thin);
      stroke-linecap: round;
    }

    .sketch-shadow {
      fill: none;
      stroke: var(--sys-color-border-subtle);
      stroke-width: var(--sys-border-width-default);
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `;

  /**
   * Deterministic seed for the sketch PRNG. Leave unset for a stable random seed
   * generated once per instance; set it to pin output (handy for tests/SSR).
   */
  @property({ type: Number }) seed?: number;

  /** Measured frame width in CSS px (border box, rounded). */
  @state() protected sketchWidth = 0;
  /** Measured frame height in CSS px (border box, rounded). */
  @state() protected sketchHeight = 0;

  /**
   * Random seed fixed once per instance; only used when `seed` is unset. A
   * host-pinned seed (via `setForcedSeed`, for snapshots) takes precedence.
   */
  private readonly autoSeed: number = forcedSeed() ?? Math.floor(Math.random() * 0x1_0000_0000);
  private resizeObserver?: ResizeObserver;
  /** A shadow {@link frame} also watched, since it can resize while the host does not. */
  private observedFrame?: HTMLElement;
  /** Last corner radius read from the surface (unclamped), to detect theme changes. */
  private lastCornerRadius?: number;

  /** The effective, lifetime-stable seed for this instance. */
  protected get effectiveSeed(): number {
    return this.seed ?? this.autoSeed;
  }

  /**
   * Element whose border box defines the sketched region. Defaults to the host;
   * override to measure a sub-region rendered in the shadow DOM.
   */
  protected get frame(): HTMLElement {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.measure());
      this.resizeObserver.observe(this);
    }
    if (this.lastCornerRadius !== undefined) {
      watchRoot(this);
    }
  }

  override disconnectedCallback(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    this.observedFrame = undefined;
    unwatchRoot(this);
    super.disconnectedCallback();
  }

  protected override firstUpdated(): void {
    this.measure();
  }

  /**
   * Element whose rendered `border-radius` the outline traces. Defaults to the
   * {@link frame}; override when the rounded background is painted by another
   * element (e.g. an inner `.content` box).
   */
  protected get radiusSurface(): Element | null {
    return this.frame;
  }

  /**
   * Corner radius in px used when the surface's computed radius is unavailable
   * (no layout engine, e.g. jsdom). Defaults to `0` (square); rounded
   * components return the radius token their background uses.
   */
  protected cornerRadiusFallback(): number {
    return 0;
  }

  private readCornerRadius(width: number, height: number): number {
    return computedRadius(this.radiusSurface, width, height) ?? this.cornerRadiusFallback();
  }

  /**
   * The effective corner radius (px) for outline geometry: the surface's
   * rendered radius — so `--sys-*` / `--comp-*` overrides are honoured — with
   * the token as fallback, clamped to half the shorter side (as both CSS and the
   * rounded-rectangle primitive do for pill-sized values). Call from
   * {@link sketch} / render so the value is read in the current update.
   */
  protected cornerRadius(width = this.sketchWidth, height = this.sketchHeight): number {
    const radius = this.readCornerRadius(width, height);
    this.lastCornerRadius = radius;
    if (this.isConnected) {
      watchRoot(this);
    }
    return Math.max(0, Math.min(radius, width / 2, height / 2));
  }

  /**
   * Re-measure the frame border box. Updates reactive state only when an integer
   * dimension actually changed, so sub-pixel reflow never triggers regeneration.
   * Also re-reads the surface's corner radius and redraws when a theme change
   * altered it (outside of any size or property change).
   */
  measure(): void {
    const frame = this.frame;
    if (this.resizeObserver && frame !== this && frame !== this.observedFrame) {
      if (this.observedFrame) this.resizeObserver.unobserve(this.observedFrame);
      this.resizeObserver.observe(frame, { box: 'border-box' });
      this.observedFrame = frame;
    }
    const rect = frame.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (width !== this.sketchWidth) {
      this.sketchWidth = width;
    }
    if (height !== this.sketchHeight) {
      this.sketchHeight = height;
    }
    if (this.lastCornerRadius !== undefined) {
      const radius = this.readCornerRadius(width, height);
      if (radius !== this.lastCornerRadius) {
        this.lastCornerRadius = radius;
        this.requestUpdate();
      }
    }
  }

  /**
   * Token-sourced geometry parameters. Defaults to `sys.sketch.*`; subclasses
   * override to use their own `comp.*` sketch tokens. Never hardcode here.
   */
  protected sketchParams(): SketchParams {
    return {
      roughness: tokens.sys.sketch.roughness,
      bowing: tokens.sys.sketch.bowing,
    };
  }

  /**
   * {@link sketchParams} plus this instance's seed. Draw extra layers with it
   * too, so a thumb or dot on top uses the same tokens as the outline.
   */
  protected sketchOptions(overrides?: Partial<SketchParams>): SketchOptions {
    return { ...this.sketchParams(), seed: this.effectiveSeed, ...overrides };
  }

  /**
   * The drawable for the current size. Defaults to a rectangle over the whole
   * frame; components with another shape (ellipse, rounded box, line) override it.
   */
  protected sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    return rectangle(0, 0, width, height, options);
  }

  /**
   * Render the `<svg>` overlay for the current measured size. Always returns an
   * `<svg class="sketch">` (empty until the frame has a non-zero box) so the
   * surrounding template structure stays stable. Subclasses place this inside a
   * `position: relative` container.
   */
  protected renderSketch(): unknown {
    const width = this.sketchWidth;
    const height = this.sketchHeight;
    const drawable =
      width > 0 && height > 0 ? this.sketch(width, height, this.sketchOptions()) : null;
    return html`<svg
      class="sketch"
      part="sketch"
      width=${width}
      height=${height}
      viewBox="0 0 ${Math.max(width, 0)} ${Math.max(height, 0)}"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      ${
        drawable
          ? [
              ...(drawable.shadowPaths ?? []).map(
                (d) => svg`<path class="sketch-shadow" d=${d}></path>`,
              ),
              ...drawable.fillPaths.map((d) => svg`<path class="sketch-fill" d=${d}></path>`),
              ...drawable.strokePaths.map((d) => svg`<path class="sketch-stroke" d=${d}></path>`),
            ]
          : nothing
      }
    </svg>`;
  }

  /**
   * A fill-only `<svg>` over the measured box, for a part drawn apart from the
   * outline such as a switch thumb. The component's CSS places and colours it
   * through `className`.
   */
  protected renderFillLayer(className: string, drawable: SketchDrawable): unknown {
    return html`<svg class=${className} viewBox="0 0 ${this.sketchWidth} ${this.sketchHeight}" aria-hidden="true" focusable="false">
      ${drawable.fillPaths.map((d) => svg`<path d=${d}></path>`)}
    </svg>`;
  }
}
