import type { SketchDrawable, SketchOptions } from '@ghds/sketch-core';
import { roundedRectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { css, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { paperEdge } from '../forced-colors.js';
import { addLightStyles } from '../light-styles.js';
import { type SketchParams, SketchyBase } from '../sketchy-base.js';
import {
  childLink,
  titleLink as findTitleLink,
  isHtmlLink,
  SlottedLinkController,
  slottedLink,
  titleLinks,
} from '../slotted-link.js';
import { toPx } from '../units.js';

export type CardVariant = 'plain' | 'sticky' | 'lined';

/** Set on the consumer's title link while the card stretches it (GHD-83). */
const TITLE_LINK_ATTRIBUTE = 'data-ghds-card-link';

/** Set on the title link while the paper draws the focus ring for it. */
const TITLE_LINK_RING_ATTRIBUTE = 'data-ghds-card-link-ring';

/** The label a card forwarded to each light-DOM link, told apart from an author's. */
const forwardedLabels = new WeakMap<HTMLAnchorElement, { card: GhCard; label: string }>();

/** The card that marked each title link, so only it unmarks the link. */
const titleLinkOwners = new WeakMap<HTMLAnchorElement, GhCard>();

function unmarkTitleLink(link: Element): void {
  link.removeAttribute(TITLE_LINK_ATTRIBUTE);
  link.removeAttribute(TITLE_LINK_RING_ATTRIBUTE);
}

/**
 * Styles for a title link, which sits inside the slotted title heading where
 * the shadow styles cannot reach (GHD-83). The link takes the title's colour,
 * and its `::after` covers the whole paper: `.body` stays unpositioned, so the
 * nearest positioned box is the paper itself (`.content`), whatever its
 * padding, height or the title's direction. While the paper
 * draws the ring, the link draws no outline of its own; a focus the card never
 * sees (a `focusin` stopped on the way) keeps it.
 */
const TITLE_LINK_STYLES = `
gh-card > [slot='title'] a[${TITLE_LINK_ATTRIBUTE}] {
  /* !important: page styles otherwise win for global "a" rules. */
  color: inherit !important;
  text-decoration: none !important;
}
gh-card > [slot='title'] a[${TITLE_LINK_ATTRIBUTE}]::after {
  content: '';
  position: absolute;
  inset: 0;
  /* A page rule on link ::after (an external-link icon) must not size it. */
  display: block !important;
  inline-size: auto !important;
  block-size: auto !important;
  min-inline-size: 0 !important;
  min-block-size: 0 !important;
  max-inline-size: none !important;
  max-block-size: none !important;
  margin: 0 !important;
  transform: none !important;
  /* Follow the link itself, so a link the page hid or disabled stays inert. */
  pointer-events: inherit !important;
  visibility: inherit !important;
  background: none !important;
  border: 0 !important;
  box-shadow: none !important;
}
gh-card > [slot='title'] a[${TITLE_LINK_ATTRIBUTE}][${TITLE_LINK_RING_ATTRIBUTE}]:focus-visible {
  outline: none;
}
`;
export type CardTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
export type CardFastener = 'none' | 'tape' | 'pin';
export type CardTilt = 'none' | 'left' | 'right';

/**
 * `<gh-card>` — a hand-drawn surface container.
 *
 * Draws a sketchy rounded-rectangle outline (radius `comp.card.radius`, matching
 * the background) around slotted content. When `elevated`,
 * the sketch engine emits an offset "drop shadow" outline (`shadowPaths`) using
 * the `sys.sketch.elevation` token to fake depth. Background, padding, radius
 * and text colour are all token-driven.
 *
 * Set `href` to make the whole card a link: the surface renders as
 * `<a class="content">` (with `target` / `rel`), gains a hover stroke and a
 * focus ring, and lifts like an `interactive` card.
 *
 * For a link that must exist before JavaScript runs (static HTML, crawlers,
 * no-JS visitors), wrap the card content in a light-DOM anchor instead:
 * `<gh-card><a href="/docs/"><h3>Docs</h3><p>…</p></a></gh-card>`. When the
 * card's only child is an `<a href>`, the surface stays a `<div>` (no shadow
 * anchor), the surface padding
 * moves onto the anchor so the whole card is clickable, and the paper shows the
 * focus ring while the anchor has keyboard focus. Like an `href` card (and
 * React's `Card asChild`) it is interactive by nature: it lifts and changes
 * stroke on hover, and lifts on keyboard focus. Any other element child (including
 * a `slot="title"` heading) turns link mode off: put the heading inside the
 * anchor. Whenever any child is an `<a href>`, the card never renders its own
 * shadow anchor, so anchors never nest, even with `href` set. `label` becomes
 * the anchor's `aria-label` unless it has its own.
 *
 * To name the link by its title alone, put the anchor inside the title
 * heading instead and set `title-link` (GHD-83):
 * `<gh-card title-link><h3 slot="title"><a href="/docs/">Docs</a></h3><p>…</p></gh-card>`.
 * When the title holds exactly one `<a href>`, the heading keeps the title
 * styling, the link takes the title colour, and the link's area covers the
 * whole card, so every point of it follows the link, new-tab clicks
 * included. The card hovers, lifts and draws its focus ring as for a wrapping
 * link, and never renders its own shadow anchor. The card adds a small
 * stylesheet for this to the document (or to the shadow root it is rendered
 * in) and marks the link with `data-ghds-card-link`. As the link covers the
 * card, the body text cannot be selected, and another control in the body
 * needs `position: relative` and a `z-index` (such as 1) to sit above the
 * link and take its own clicks. Don't position the heading or anything around
 * the link (`position: relative`): the link's area would cover that box
 * instead of the card.
 *
 * @slot title - Optional heading, rendered before the body with title styling.
 * @slot - Card body. A slotted `h1`–`h3` also gets title styling.
 */
@customElement('gh-card')
export class GhCard extends SketchyBase {
  static override styles = [
    SketchyBase.sketchStyles,
    css`
      :host {
        display: block;
        color: var(--sys-color-border-default);
      }

      .content {
        --_pad-block-start: var(--sys-spacing-lg);
        --_pad-inline-end: var(--sys-spacing-lg);
        --_pad-block-end: var(--sys-spacing-lg);
        --_pad-inline-start: var(--sys-spacing-lg);
        position: relative;
        box-sizing: border-box;
        padding-block-start: var(--_pad-block-start);
        padding-inline-end: var(--_pad-inline-end);
        padding-block-end: var(--_pad-block-end);
        padding-inline-start: var(--_pad-inline-start);
        background: var(--sys-color-bg-surface);
        border-radius: var(--comp-card-radius);
        color: var(--sys-color-text-primary);
        font-family: var(--sys-typography-body-fontFamily);
        font-size: var(--sys-typography-body-fontSize);
        font-weight: var(--sys-typography-body-fontWeight);
        line-height: var(--sys-typography-body-lineHeight);
      }

      .content {
        --_angle: 0deg;
      }

      /* The sketch outline paints with currentColor; give it the card stroke token. */
      .content > .sketch {
        color: var(--comp-card-stroke-default);
      }

      a.content {
        display: block;
        text-decoration: none;
        cursor: pointer;
      }

      /*
       * Light-DOM link card (GHD-71): the padding moves from the surface onto
       * the slotted anchor (the --_pad-* values inherit through the slot), so
       * the anchor covers the whole card and every point of it is clickable.
       */
      .content.link {
        padding: 0;
      }

      .content.link ::slotted(a) {
        display: block;
        padding-block-start: var(--_pad-block-start);
        padding-inline-end: var(--_pad-inline-end);
        padding-block-end: var(--_pad-block-end);
        padding-inline-start: var(--_pad-inline-start);
        border-radius: inherit;
        /* !important: page styles otherwise win over ::slotted() for global "a" rules. */
        color: inherit !important;
        text-decoration: none !important;
        cursor: pointer;
      }

      /* The ring is drawn on the paper (follows tilt and corner radius), not the anchor. */
      .content.link ::slotted(a:focus-visible) {
        outline: none;
      }

      .content.link.focus-visible,
      .content.stretched.focus-visible {
        outline: var(--sys-border-width-thick) solid var(--comp-card-focus-ring);
        outline-offset: var(--sys-spacing-xs);
      }

      /*
       * A focusable host (tabindex on gh-card) moves its ring onto the paper:
       * an outline on .content follows the folded corner radius and the tilt,
       * where the browser's default host outline is an upright rectangle.
       */
      :host(:focus-visible) {
        outline: none;
      }

      a.content:focus-visible,
      :host(:focus-visible) .content {
        outline: var(--sys-border-width-thick) solid var(--comp-card-focus-ring);
        outline-offset: var(--sys-spacing-xs);
      }

      @media (hover: hover) {
        a.content:hover > .sketch {
          color: var(--comp-card-stroke-hover);
        }

        /* A light-DOM link card is interactive by nature, like an href card and
           React's Card asChild: hover stroke without the interactive attribute. */
        :host(:hover) .content.link > .sketch,
        :host(:hover) .content.stretched > .sketch {
          color: var(--comp-card-stroke-hover);
        }
      }

      :host([fastener='tape']) .content,
      :host([fastener='pin']) .content {
        transform-origin: 50% 0;
      }

      :host([variant='sticky']) .content {
        background: var(--comp-card-sticky-bg-neutral);
        border-radius: var(--comp-card-sticky-radius-small) var(--comp-card-sticky-radius-small)
          var(--comp-card-sticky-radius-small) var(--comp-card-sticky-radius-fold);
        box-shadow: var(--comp-card-sticky-shadow);
        --_pad-block-start: var(--comp-card-sticky-padding-top);
        --_pad-inline-end: var(--comp-card-sticky-padding-inline);
        --_pad-block-end: var(--comp-card-sticky-padding-bottom);
        --_pad-inline-start: var(--comp-card-sticky-padding-inline);
      }

      :host([variant='sticky'][tone='neutral']) .content {
        background: var(--comp-card-sticky-bg-neutral);
      }

      :host([variant='sticky'][tone='primary']) .content {
        background: var(--comp-card-sticky-bg-primary);
      }

      :host([variant='sticky'][tone='success']) .content {
        background: var(--comp-card-sticky-bg-success);
      }

      :host([variant='sticky'][tone='warning']) .content {
        background: var(--comp-card-sticky-bg-warning);
      }

      :host([variant='sticky'][tone='danger']) .content {
        background: var(--comp-card-sticky-bg-danger);
      }

      :host([variant='sticky'][tone='info']) .content {
        background: var(--comp-card-sticky-bg-info);
      }

      :host([variant='lined']) .content {
        background-color: var(--comp-card-lined-bg);
        /* Rules are symmetric; the margin line is the direction-aware .margin-line element. */
        background-image: repeating-linear-gradient(
          180deg,
          transparent 0,
          transparent calc(var(--comp-card-lined-rule-gap) - var(--comp-card-lined-rule-width)),
          var(--comp-card-lined-rule-color)
            calc(var(--comp-card-lined-rule-gap) - var(--comp-card-lined-rule-width)),
          var(--comp-card-lined-rule-color) var(--comp-card-lined-rule-gap)
        );
        background-position: 0 var(--comp-card-lined-padding-top);
        background-size: 100% var(--comp-card-lined-rule-gap);
        background-repeat: repeat;
        border-radius: var(--comp-card-lined-radius);
        box-shadow: var(--comp-card-lined-shadow);
        --_pad-block-start: var(--comp-card-lined-padding-top);
        --_pad-inline-end: var(--comp-card-lined-padding-inline);
        --_pad-block-end: var(--comp-card-lined-padding-bottom);
        --_pad-inline-start: var(--comp-card-lined-padding-start);
      }

      /* Rendered before .body (position: relative), so the content paints over it. */
      .margin-line {
        position: absolute;
        inset-block: 0;
        inset-inline-start: var(--comp-card-lined-margin-offset);
        inline-size: var(--comp-card-lined-margin-width);
        background: var(--comp-card-lined-margin-color);
        pointer-events: none;
      }

      /* Edge of a paper card in high contrast mode (GHD-143), where the browser
         drops the paper colour and the shadow. A layer of its own, as the focus
         ring is an outline on .content; it follows the folded corner and the tilt.
         Rendered first, so a fastener lies over the edge as it lies over the paper. */
      .edge {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
        ${paperEdge}
      }

      :host([variant='sticky'][tilt='left']) .content {
        --_angle: calc(var(--comp-card-tilt-sticky) * -1deg);
        transform: rotate(var(--_angle));
      }

      :host([variant='sticky'][tilt='right']) .content {
        --_angle: calc(var(--comp-card-tilt-sticky) * 1deg);
        transform: rotate(var(--_angle));
      }

      :host([variant='lined'][tilt='left']) .content {
        --_angle: calc(var(--comp-card-tilt-lined) * -1deg);
        transform: rotate(var(--_angle));
      }

      :host([variant='lined'][tilt='right']) .content {
        --_angle: calc(var(--comp-card-tilt-lined) * 1deg);
        transform: rotate(var(--_angle));
      }

      .fastener-tape {
        position: absolute;
        top: calc(var(--comp-card-fastener-tape-height) / -2);
        left: 50%;
        box-sizing: border-box;
        width: var(--comp-card-fastener-tape-width);
        height: var(--comp-card-fastener-tape-height);
        background: var(--comp-card-fastener-tape-bg);
        border-inline: var(--comp-card-fastener-tape-border-width) dashed
          var(--comp-card-fastener-tape-border-color);
        opacity: var(--comp-card-fastener-tape-opacity);
        pointer-events: none;
        transform: translateX(-50%)
          rotate(calc(-1 * var(--_angle) - var(--comp-card-fastener-tape-tilt) * 1deg));
      }

      .fastener-pin {
        position: absolute;
        top: 0;
        left: 50%;
        width: var(--comp-card-fastener-pin-size);
        height: auto;
        overflow: visible;
        pointer-events: none;
        /* Head centre (14, 11) of the 28x30 viewBox lands on the top edge. */
        transform: translate(-50%, -36.6667%);
      }

      .fastener-pin .pin-shadow {
        fill: var(--comp-card-fastener-pin-shadow);
        fill-opacity: var(--comp-card-fastener-pin-shadowOpacity);
      }

      .fastener-pin .pin-needle {
        stroke: var(--comp-card-fastener-pin-needle);
      }

      .fastener-pin .pin-head {
        fill: var(--comp-card-fastener-pin-color-neutral);
      }

      .fastener-pin .pin-highlight {
        fill: var(--comp-card-fastener-pin-highlight);
        fill-opacity: var(--comp-card-fastener-pin-highlightOpacity);
      }

      :host([tone='neutral']) .fastener-pin .pin-head {
        fill: var(--comp-card-fastener-pin-color-neutral);
      }

      :host([tone='primary']) .fastener-pin .pin-head {
        fill: var(--comp-card-fastener-pin-color-primary);
      }

      :host([tone='success']) .fastener-pin .pin-head {
        fill: var(--comp-card-fastener-pin-color-success);
      }

      :host([tone='warning']) .fastener-pin .pin-head {
        fill: var(--comp-card-fastener-pin-color-warning);
      }

      :host([tone='danger']) .fastener-pin .pin-head {
        fill: var(--comp-card-fastener-pin-color-danger);
      }

      :host([tone='info']) .fastener-pin .pin-head {
        fill: var(--comp-card-fastener-pin-color-info);
      }

      :host([interactive]) .content,
      .content.link,
      .content.stretched,
      a.content {
        transition:
          transform var(--comp-card-hover-duration) var(--comp-card-hover-easing),
          box-shadow var(--comp-card-hover-duration) var(--comp-card-hover-easing);
      }

      @media (hover: hover) {
        /* :host([tilt]) out-ranks the resting tilt rules (see the focus rule below). */
        :host([interactive]) .content:hover,
        :host(:hover) .content.link,
        :host(:hover) .content.stretched,
        :host([tilt]) a.content:hover,
        a.content:hover {
          transform: translateY(calc(var(--comp-card-hover-lift) * -1))
            rotate(calc(var(--_angle) - var(--comp-card-hover-rotate) * 1deg));
        }

        :host([interactive][variant='sticky']) .content:hover,
        :host([interactive][variant='lined']) .content:hover,
        :host([variant='sticky']:hover) .content.link,
        :host([variant='lined']:hover) .content.link,
        :host([variant='sticky']:hover) .content.stretched,
        :host([variant='lined']:hover) .content.stretched,
        :host([variant='sticky']) a.content:hover,
        :host([variant='lined']) a.content:hover {
          box-shadow: var(--comp-card-hover-shadow);
        }
      }

      /* The host form also matches when the host itself is focused (tabindex on gh-card).
         Scoped to the plain div surface: a link card (shadow or light-DOM anchor)
         lifts only on keyboard focus (focus-visible), like React's Card asChild.
         The :host([tilt]) forms out-rank the resting tilt rules
         (:host([variant][tilt]) .content), so a tilted link card lifts on
         keyboard focus as it does on hover. */
      :host([interactive]) div.content:not(.link):not(.stretched):focus-within,
      :host([interactive]:focus-within) div.content:not(.link):not(.stretched),
      :host([tilt]) .content.link.focus-visible,
      :host([tilt]) .content.stretched.focus-visible,
      :host([tilt]) a.content:focus-visible,
      .content.link.focus-visible,
      .content.stretched.focus-visible,
      a.content:focus-visible {
        transform: translateY(calc(var(--comp-card-hover-lift) * -1))
          rotate(calc(var(--_angle) - var(--comp-card-hover-rotate) * 1deg));
      }

      :host([interactive][variant='sticky']) div.content:not(.link):not(.stretched):focus-within,
      :host([interactive][variant='lined']) div.content:not(.link):not(.stretched):focus-within,
      :host([variant='sticky']) .content.link.focus-visible,
      :host([variant='lined']) .content.link.focus-visible,
      :host([variant='sticky']) .content.stretched.focus-visible,
      :host([variant='lined']) .content.stretched.focus-visible,
      :host([variant='sticky']) a.content:focus-visible,
      :host([variant='lined']) a.content:focus-visible {
        box-shadow: var(--comp-card-hover-shadow);
      }

      :host([interactive][variant='sticky']:focus-within) div.content:not(.link):not(.stretched),
      :host([interactive][variant='lined']:focus-within) div.content:not(.link):not(.stretched) {
        box-shadow: var(--comp-card-hover-shadow);
      }

      @media (prefers-reduced-motion: reduce) {
        :host([interactive]) .content,
        .content.link,
        .content.stretched,
        a.content {
          transition: none;
        }
      }

      .body {
        position: relative;
      }

      /* A title link's overlay (GHD-83) is sized from its nearest positioned
         box. .body stays unpositioned so that box is the paper (.content)
         itself; the paper isolates its painting so the decorations, sent
         below the content, still paint over its background. */
      .content.stretched {
        isolation: isolate;
      }

      .content.stretched > .body {
        position: static;
      }

      .content.stretched > :not(.body) {
        z-index: -1;
      }

      ::slotted(h1),
      ::slotted(h2),
      ::slotted(h3),
      ::slotted([slot='title']) {
        margin: 0 0 var(--sys-spacing-sm);
        font-family: var(--sys-typography-title-fontFamily);
        font-size: var(--sys-typography-title-fontSize);
        font-weight: var(--sys-typography-title-fontWeight);
        line-height: var(--sys-typography-title-lineHeight);
        color: var(--sys-color-text-primary);
      }
    `,
  ];

  /** When true, render a sketch drop-shadow to suggest elevation. */
  @property({ type: Boolean, reflect: true }) elevated = false;

  /**
   * Surface treatment: sketch-outlined `plain`, or CSS paper `sticky` / `lined`.
   * Any other value renders as `plain`.
   */
  @property({ type: String, reflect: true }) variant: CardVariant = 'plain';

  /** Paper colour of a `sticky` card and the pin head colour on every variant. */
  @property({ type: String, reflect: true }) tone: CardTone = 'neutral';

  /** Decorative tape or pin overhanging the top edge; renders on every variant. */
  @property({ type: String, reflect: true }) fastener: CardFastener = 'none';

  /** Lean of paper variants; no effect on `plain`. */
  @property({ type: String, reflect: true }) tilt: CardTilt = 'none';

  /** Lifts on hover and while focus is inside. */
  @property({ type: Boolean, reflect: true }) interactive = false;

  /**
   * Optional accessible label. A plain card exposes a labelled group; a link
   * card puts the label on its anchor.
   */
  @property({ type: String }) label = '';

  /**
   * Stretch the link in the title over the whole card (GHD-83): with exactly
   * one `<a href>` in the `slot="title"` heading, every point of the card
   * follows it, and the link is named by the title alone. Opt-in, as React's
   * `CardLink` is, so a link in the title of an existing card never starts
   * covering the controls in its body.
   */
  @property({ type: Boolean, attribute: 'title-link', reflect: true }) titleLink = false;

  /** When set (non-empty), the whole card renders as a link (`<a href>`). */
  @property({ type: String }) href?: string;

  /** Anchor `target`, forwarded only when `href` is set. */
  @property({ type: String }) target?: string;

  /** Anchor `rel`, forwarded only when `href` is set. */
  @property({ type: String }) rel?: string;

  /**
   * The light-DOM child anchor that has keyboard focus (`:focus-visible`), if
   * any. Tracked whether or not the card is in link mode, so a card that enters
   * link mode while its anchor is focused (e.g. a title heading is removed)
   * draws the ring on the paper at once, without a new `focusin`.
   */
  @state() private focusVisibleLink: HTMLAnchorElement | null = null;

  /** True when the surface renders as a (shadow) link. */
  private get isLink(): boolean {
    return (
      this.href !== undefined &&
      this.href !== '' &&
      childLink(this) === null &&
      // Any title link, not only a single one: the shadow anchor must never
      // wrap the links of a title-link card's title.
      !(this.titleLink && titleLinks(this).length > 0)
    );
  }

  /** The consumer's light-DOM `<a href>` when it is the card's only child (GHD-71). */
  private get slottedAnchor(): HTMLAnchorElement | null {
    return slottedLink(this);
  }

  /** The only link in the card's title, stretched over the card with `title-link` (GHD-83). */
  private get titleAnchor(): HTMLAnchorElement | null {
    return this.titleLink && !this.slottedAnchor ? findTitleLink(this) : null;
  }

  /** The consumer's light-DOM link, wrapping the content or in the title. */
  private get lightAnchor(): HTMLAnchorElement | null {
    return this.slottedAnchor ?? this.titleAnchor;
  }

  /** The title link the card marked with {@link TITLE_LINK_ATTRIBUTE}. */
  private markedTitleLink: HTMLAnchorElement | null = null;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The slotted anchor `label` was forwarded to, and the value forwarded. */
  private labelledLink: { anchor: HTMLAnchorElement; label: string } | null = null;

  constructor() {
    super();
    // Re-render when the child anchor appears, disappears, or gains/loses
    // `href`, and when a title heading is added or removed (only the title slot
    // changes then, so the default slot's `slotchange` never fires), or a link
    // inside it changes.
    new SlottedLinkController(this, { deepIn: '[slot="title"]' });
    this.addEventListener('focusin', this.refreshLinkFocusVisible);
    // Capture: a link that stops its bubbling focusout must not leave the ring.
    this.addEventListener('focusout', this.handleFocusOut, { capture: true });
    // Keyboard input after a mouse focus makes :focus-visible match without a
    // new focusin; re-read it so the paper ring follows (the anchor's own
    // outline is suppressed in favour of the paper's).
    this.addEventListener('keydown', this.refreshLinkFocusVisible);
    this.addEventListener('keyup', this.refreshLinkFocusVisible);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    // A detached card no longer sees its link move into another card, which
    // would read the forwarded label as the author's: release it now. The
    // reconnect update forwards it again.
    const labelled = this.labelledLink;
    if (labelled) {
      // Drop the ownership even when the author has replaced the label, so a
      // label they later set to the same text is not read as forwarded.
      if (forwardedLabels.get(labelled.anchor)?.card === this) {
        if (labelled.anchor.getAttribute('aria-label') === labelled.label) {
          labelled.anchor.removeAttribute('aria-label');
        }
        forwardedLabels.delete(labelled.anchor);
      }
      this.labelledLink = null;
    }
    // Likewise the title link's mark: a link reused elsewhere must not keep
    // the overlay. The reconnect update marks it again.
    const marked = this.markedTitleLink;
    if (marked) {
      if (titleLinkOwners.get(marked) === this) {
        unmarkTitleLink(marked);
        titleLinkOwners.delete(marked);
      }
      this.markedTitleLink = null;
    }
  }

  /** The anchor of a link card (light-DOM or shadow), or null when the card is not a link. */
  private get anchor(): HTMLAnchorElement | null {
    const light = this.lightAnchor;
    if (light) return light;
    return this.isLink ? this.renderRoot.querySelector<HTMLAnchorElement>('a.content') : null;
  }

  /** Re-read `:focus-visible` on a focused child anchor (focusin, keydown, keyup). */
  private readonly refreshLinkFocusVisible = (event: Event): void => {
    const target = event.target;
    // Any link in the title too, not only the title link: one of two links
    // becomes the title link when the other is removed, with no new focusin.
    if (
      isHtmlLink(target) &&
      (target.parentElement === this || target.closest('[slot="title"]')?.parentElement === this)
    ) {
      this.focusVisibleLink = matchesFocusVisible(target) ? target : null;
    }
  };

  private readonly handleFocusOut = (event: FocusEvent): void => {
    if (event.target === this.focusVisibleLink) {
      this.focusVisibleLink = null;
    }
  };

  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
  };

  /** A link card forwards focus to its anchor, the real focus target. */
  override focus(options?: FocusOptions): void {
    const anchor = this.anchor;
    if (anchor) anchor.focus(options);
    else super.focus(options);
  }

  /** A link card forwards programmatic clicks to its anchor, so `click()` follows the link. */
  override click(): void {
    const anchor = this.anchor;
    if (anchor) anchor.click();
    else super.click();
  }

  protected override updated(): void {
    // A link card's semantics come from its anchor, so the host stays role-less.
    if (this.label && !this.isLink && !this.lightAnchor) {
      this.internals.role = 'group';
      this.internals.ariaLabel = this.label;
    } else {
      this.internals.role = null;
      this.internals.ariaLabel = null;
    }
    // An update can land after the card disconnected (a property changed in
    // the same tick): leave the link alone, the reconnect update syncs it.
    if (this.isConnected) {
      this.syncLinkLabel();
      this.syncTitleLink();
    }
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // A link that already has the focus as it becomes the title link (tabbed
    // to in static HTML before the card upgraded) gets no focusin, and the
    // light-DOM styles drop its own outline: read its focus now.
    const anchor = this.titleAnchor;
    if (anchor && anchor !== this.markedTitleLink && isFocused(anchor)) {
      this.focusVisibleLink = matchesFocusVisible(anchor) ? anchor : null;
    }
    // Firefox can remove a focused link without a focusout reaching the card;
    // a link put back without the focus must not keep the ring.
    if (this.focusVisibleLink && !isFocused(this.focusVisibleLink)) {
      this.focusVisibleLink = null;
    }
  }

  /** Mark the title link for the light-DOM styles, and unmark one that stopped being it. */
  private syncTitleLink(): void {
    const anchor = this.titleAnchor;
    const marked = this.markedTitleLink;
    if (marked && marked !== anchor) {
      // A link another card has marked since is that card's.
      if (titleLinkOwners.get(marked) === this) {
        unmarkTitleLink(marked);
        titleLinkOwners.delete(marked);
      }
      this.markedTitleLink = null;
    }
    // A marked link moved into this title that this card does not stretch
    // (its title now holds two links) must not keep the overlay.
    for (const child of this.children) {
      if (child.getAttribute('slot') !== 'title') continue;
      for (const link of child.querySelectorAll<HTMLAnchorElement>(`a[${TITLE_LINK_ATTRIBUTE}]`)) {
        // A nested card's title link is that card's.
        if (link === anchor || link.parentElement?.closest('gh-card') !== this) continue;
        unmarkTitleLink(link);
        titleLinkOwners.delete(link);
      }
    }
    if (!anchor) return;
    addLightStyles(this, 'gh-card', TITLE_LINK_STYLES);
    anchor.setAttribute(TITLE_LINK_ATTRIBUTE, '');
    anchor.toggleAttribute(TITLE_LINK_RING_ATTRIBUTE, this.focusVisibleLink === anchor);
    titleLinkOwners.set(anchor, this);
    this.markedTitleLink = anchor;
  }

  /**
   * Forward `label` to a light-DOM link as its `aria-label`, like the shadow
   * anchor of an `href` card. A consumer-authored `aria-label` wins and is never
   * touched; the forwarded one is removed when `label` is cleared or the anchor
   * stops being the card's link.
   */
  private syncLinkLabel(): void {
    const anchor = this.lightAnchor;
    const previous = this.labelledLink;
    if (previous && (previous.anchor !== anchor || !this.label)) {
      // Only a label this card still owns: another card may have forwarded
      // the same text to the link since it moved.
      // Drop this card's ownership even when the author replaced the label,
      // so a label they later set to the same text is not read as forwarded.
      const owner = forwardedLabels.get(previous.anchor)?.card;
      if (owner === undefined || owner === this) {
        if (previous.anchor.getAttribute('aria-label') === previous.label) {
          previous.anchor.removeAttribute('aria-label');
        }
        forwardedLabels.delete(previous.anchor);
      }
      this.labelledLink = null;
    }
    // A label another card forwarded stays on a link that moved here while
    // that card was disconnected: it is no author's, so drop it.
    if (anchor && this.labelledLink?.anchor !== anchor) {
      const stale = forwardedLabels.get(anchor);
      if (stale && stale.card !== this && anchor.getAttribute('aria-label') === stale.label) {
        anchor.removeAttribute('aria-label');
        forwardedLabels.delete(anchor);
      }
    }
    if (!anchor || !this.label) return;
    if (this.labelledLink) {
      if (anchor.getAttribute('aria-label') !== this.labelledLink.label) {
        // The consumer replaced the forwarded label: it is theirs now, even
        // if they later set the forwarded text again.
        forwardedLabels.delete(anchor);
        this.labelledLink = null;
        return;
      }
    } else if (anchor.hasAttribute('aria-label')) {
      return;
    }
    anchor.setAttribute('aria-label', this.label);
    forwardedLabels.set(anchor, { card: this, label: this.label });
    this.labelledLink = { anchor, label: this.label };
  }

  protected override sketch(width: number, height: number, options: SketchOptions): SketchDrawable {
    return roundedRectangle(0, 0, width, height, this.cornerRadius(width, height), options);
  }

  /** The rounded background is painted by `.content`; trace its rendered radius. */
  protected override get radiusSurface(): Element | null {
    return this.renderRoot.querySelector('.content');
  }

  protected override cornerRadiusFallback(): number {
    return toPx(tokens.comp.card.radius);
  }

  protected override sketchParams(): SketchParams {
    const base: SketchParams = {
      roughness: tokens.sys.sketch.roughness,
      bowing: tokens.sys.sketch.bowing,
    };
    return this.elevated ? { ...base, elevation: tokens.sys.sketch.elevation } : base;
  }

  private renderFastener(): unknown {
    if (this.fastener === 'tape') {
      return html`<span class="fastener-tape" aria-hidden="true"></span>`;
    }
    if (this.fastener === 'pin') {
      return html`<svg
        class="fastener-pin"
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 28 30"
      >
        <ellipse class="pin-shadow" cx="17" cy="24" rx="7" ry="3"></ellipse>
        <line
          class="pin-needle"
          x1="14"
          y1="14"
          x2="16"
          y2="24"
          stroke-width="2"
          stroke-linecap="round"
        ></line>
        <circle class="pin-head" cx="14" cy="11" r="10"></circle>
        <circle class="pin-highlight" cx="10.5" cy="7.5" r="3.5"></circle>
      </svg>`;
    }
    return nothing;
  }

  protected override render(): unknown {
    const surface: TemplateResult = html`
      ${
        this.variant === 'sticky' || this.variant === 'lined'
          ? html`<span class="edge" aria-hidden="true"></span>`
          : nothing
      }
      ${this.variant === 'sticky' || this.variant === 'lined' ? nothing : this.renderSketch()}
      ${this.renderFastener()}
      ${
        this.variant === 'lined'
          ? html`<span class="margin-line" aria-hidden="true"></span>`
          : nothing
      }
      <div class="body">
        <slot name="title" @slotchange=${this.handleSlotChange}></slot>
        <slot @slotchange=${this.handleSlotChange}></slot>
      </div>
    `;
    if (this.isLink) {
      return html`<a
        class="content"
        part="content"
        href=${ifDefined(this.href)}
        target=${ifDefined(this.target)}
        rel=${ifDefined(this.rel)}
        aria-label=${this.label || nothing}
        >${surface}</a
      >`;
    }
    const wrapping = this.slottedAnchor;
    const anchor = wrapping ?? this.titleAnchor;
    return html`<div
      class=${classMap({
        content: true,
        link: wrapping !== null,
        stretched: wrapping === null && anchor !== null,
        'focus-visible': anchor !== null && this.focusVisibleLink === anchor,
      })}
      part="content"
    >
      ${surface}
    </div>`;
  }
}

/** Whether `element` has the focus in its document or shadow root. */
function isFocused(element: Element): boolean {
  const root = element.getRootNode() as Document | ShadowRoot;
  return root.activeElement === element;
}

/**
 * Whether a focused element should show a focus ring (`:focus-visible`).
 * Environments without the selector (older engines) always show it.
 */
function matchesFocusVisible(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-card': GhCard;
  }
}
