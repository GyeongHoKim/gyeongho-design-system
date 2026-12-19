import { tokens } from '@ghds/tokens';
import { Slot, Slottable } from '@radix-ui/react-slot';
import {
  type AnchorHTMLAttributes,
  type CSSProperties,
  createContext,
  type FocusEvent,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.js';
import { useSketch } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import { mergeRefs } from '../lib/mergeRefs.js';
import { outlineRadius, toPx } from '../lib/units.js';
import { CardFastenerMark } from './CardFastener.js';
import {
  type CardFastener,
  type CardTilt,
  type CardTone,
  type CardVariant,
  cardBodyStyle,
  linedMarginStyle,
  paperEdgeLayerStyle,
  paperStyle,
  tiltAngle,
} from './cardPaper.js';
import { SketchSurface, sketchHostStyle } from './SketchSurface.js';

export type { CardFastener, CardTilt, CardTone, CardVariant };

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Fill style of the card body. `'solid'` (default) paints a hand-cut paper
   * surface; `'hachure'` gives a sketched, translucent fill. Applies to the
   * `plain` variant only.
   */
  fill?: 'solid' | 'hachure';
  /**
   * Surface treatment. `'plain'` (default) is the sketch-outlined card;
   * `'sticky'` is a coloured note with a folded corner; `'lined'` is ruled
   * notebook paper. Paper variants render a plain `div` with no sketch outline.
   */
  variant?: CardVariant;
  /**
   * Colour tone. Sets the paper colour of a `sticky` card and the pin head
   * colour on every variant. Default `'neutral'`.
   */
  tone?: CardTone;
  /** Tape or pin mark at the top edge; renders on every variant. Default `'none'`. */
  fastener?: CardFastener;
  /** Leans a paper card by a token angle; no effect on `plain`. Default `'none'`. */
  tilt?: CardTilt;
  /**
   * Lifts the card on mouse hover and while focus is inside. Paper variants
   * also gain a raised shadow; a `plain` card only moves (no shadow change).
   * Default `false`. (Independently of this prop, a card made focusable with
   * `tabIndex` shows the `comp.card.focus.ring` outline on keyboard focus
   * instead of the browser default.)
   */
  interactive?: boolean;
  /**
   * Render as the single child element (Radix `Slot`) instead of a `<div>`,
   * e.g. `<Card asChild><a href="/docs">…</a></Card>` to make the whole card a
   * link. The child keeps its own semantics and receives the card's styles and
   * decorations. An `asChild` card is treated as interactive: it lifts on hover
   * and focus, a `plain` card's stroke darkens on hover, and keyboard focus
   * shows a focus ring. Default `false`.
   */
  asChild?: boolean;
  /**
   * Inline style. Merged last on every variant, so it overrides the card's own
   * styles (for example `margin` or `transform`).
   */
  style?: CSSProperties;
}

const card = tokens.comp.card;
const c = cssVars.comp.card;
const STROKE_WIDTH = toPx(tokens.sys.border.width.default);
const INSET = STROKE_WIDTH;
const FOCUS_RING_WIDTH = toPx(tokens.sys.border.width.thick);

/** Whether `element` shows keyboard focus; true where `:focus-visible` is unsupported. */
function isFocusVisible(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}

/**
 * A hand-drawn surface container. The sketchy border + paper fill are generated
 * by `@ghds/sketch-core` (via {@link useSketch}); every color, padding, radius,
 * typography and sketch parameter comes from `@ghds/tokens` (`comp.card.*`).
 * Renders a plain `<div>`, so any ARIA role/landmark is the caller's to set;
 * with `asChild` it renders as its single child element instead (e.g. a link).
 */
export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    fill = 'solid',
    variant = 'plain',
    tone = 'neutral',
    fastener = 'none',
    tilt = 'none',
    interactive: interactiveProp = false,
    asChild = false,
    children,
    style,
    ...rest
  },
  forwardedRef,
) {
  const { onPointerEnter, onPointerLeave, onFocus, onBlur, onKeyDown, onKeyUp } = rest;
  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLDivElement>({
    fillStyle: fill,
    roughness: card.sketch.roughness,
    bowing: card.sketch.bowing,
    hachureGap: tokens.sys.sketch.hachureGap,
    hachureAngle: tokens.sys.sketch.hachureAngle,
    inset: INSET,
    // Same corner radius as gh-card's and the RN Card's plain surface, unless a
    // caller's `style.borderRadius` reshapes the root (and its focus ring).
    radius: outlineRadius(style?.borderRadius, card.radius),
  });

  // The root element, to tell whether the focus is still inside the card.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const ref = mergeRefs(sketchRef, forwardedRef, rootRef);
  // Stable, as the paper root took `forwardedRef` itself before, so a
  // rerender does not call the consumer's callback ref again.
  const paperRef = useMemo(() => mergeRefs(forwardedRef, rootRef), [forwardedRef]);

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [focusVisible, setFocusVisible] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  // The CardLinks inside this card (GHD-83); only a sole one is stretched, as
  // gh-card stretches a title with exactly one link.
  const [links, setLinks] = useState<readonly HTMLAnchorElement[]>([]);
  const titleLink = links.length === 1 ? (links[0] ?? null) : null;
  const linkContext = useMemo<CardLinkContextValue>(
    () => ({
      contains: (node) => rootRef.current?.contains(node) ?? false,
      register: (link) => {
        // A CardLink portaled out of the card gets its context but is not in
        // it: stretched, it would cover some other box.
        if (!rootRef.current?.contains(link)) return () => {};
        setLinks((current) => [...current, link]);
        // The card clears the ring on its own blur, which a CardLink onBlur
        // that stops propagation keeps from it: listen on the link itself.
        const handleLinkBlur = (event: globalThis.FocusEvent) => {
          const next = event.relatedTarget;
          const root = rootRef.current;
          if (!(next instanceof Node && root?.contains(next))) setFocused(false);
          setFocusVisible(false);
        };
        link.addEventListener('blur', handleLinkBlur);
        return () => {
          link.removeEventListener('blur', handleLinkBlur);
          setLinks((current) => current.filter((item) => item !== link));
          // A focused link removed from the page gets no blur event.
          const root = rootRef.current;
          const active = root ? (root.getRootNode() as Document | ShadowRoot).activeElement : null;
          if (!(root && active && root.contains(active))) setFocused(false);
          // The ring stays while the card itself has the focus.
          if (active !== root) setFocusVisible(false);
        };
      },
    }),
    [],
  );
  // Focus can arrive before a link becomes the card's link, with no focus
  // event left to tell the card (a link focused as it mounts).
  useEffect(() => {
    if (!titleLink) return;
    if ((titleLink.getRootNode() as Document | ShadowRoot).activeElement === titleLink) {
      setFocused(true);
      setFocusVisible(isFocusVisible(titleLink));
    }
    // A focused link that stops being the card's link (a second CardLink
    // came) takes its ring back; a ring on the card itself stays.
    return () => {
      const root = rootRef.current;
      const active = root ? (root.getRootNode() as Document | ShadowRoot).activeElement : null;
      if (active !== root) setFocusVisible(false);
    };
  }, [titleLink]);

  // A link card, whether the card is the link (`asChild`) or holds a CardLink.
  const linkCard = asChild || titleLink !== null;
  // A slotted child (typically a link) is interactive by nature.
  const interactive = interactiveProp || linkCard;
  // The card itself takes focus: an `asChild` link or a `tabIndex` card. Like
  // gh-card's `:host(:focus-visible)`, its ring replaces the browser default
  // whether or not it is interactive.
  const focusable = asChild || rest.tabIndex != null;

  // Leave handlers are only attached while interactive (focus handlers while
  // focusable), so drop any stale state when that turns off; otherwise turning
  // it back on would lift a card that isn't hovered.
  if (!interactive && (hovered || focused)) {
    setHovered(false);
    setFocused(false);
  }
  if (!interactive && !focusable && focusVisible) setFocusVisible(false);

  // Anything other than a known paper variant renders as plain.
  const paper = variant === 'sticky' || variant === 'lined' ? variant : null;
  const cardAngle = paper ? tiltAngle(paper, tilt) : '0deg';
  const mark =
    fastener === 'none' ? null : (
      <CardFastenerMark kind={fastener} tone={tone} cardAngle={cardAngle} />
    );

  // A link card lifts only on keyboard focus, like the web component's
  // `a.content:focus-visible`; a mouse-focused link stays flat. A plain
  // interactive card keeps lifting on any focus within (`:focus-within`).
  const lifted = interactive && (hovered || (linkCard ? focusVisible : focused));
  // The element whose keyboard focus the card shows: the card itself (an
  // `asChild` link or a `tabIndex` card) or its CardLink.
  const showsFocusOf = (target: EventTarget) => (target === titleLink ? titleLink : null);
  const interactiveStyle: CSSProperties = interactive
    ? {
        transition: reducedMotion
          ? 'none'
          : `transform ${c.hover.duration} ${c.hover.easing}, box-shadow ${c.hover.duration} ${c.hover.easing}`,
        ...(lifted
          ? {
              transform: `translateY(calc(${c.hover.lift} * -1)) rotate(calc(${cardAngle} - ${c.hover.rotate} * 1deg))`,
              // A plain card's surface is the sketch SVG; a box shadow would be rectangular.
              ...(paper ? { boxShadow: c.hover.shadow } : {}),
            }
          : {}),
      }
    : {};
  const focusHandlers =
    interactive || focusable
      ? {
          onFocus: (event: FocusEvent<HTMLDivElement>) => {
            if (interactive) setFocused(true);
            // The ring marks the card itself (an `asChild` link or a `tabIndex` card)
            // or its CardLink, not any other focused descendant.
            const shown =
              event.target === event.currentTarget
                ? event.currentTarget
                : showsFocusOf(event.target);
            setFocusVisible(shown !== null && isFocusVisible(shown));
            onFocus?.(event);
          },
          onBlur: (event: FocusEvent<HTMLDivElement>) => {
            const next = event.relatedTarget;
            if (!(next instanceof Node && event.currentTarget.contains(next))) setFocused(false);
            setFocusVisible(false);
            onBlur?.(event);
          },
          // A mouse-focused card starts matching `:focus-visible` once a key is
          // pressed (as gh-card's live `:host(:focus-visible)` does), but no new
          // focus event fires, so re-check on key events while the card itself
          // has focus.
          onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
            const shown =
              event.target === event.currentTarget
                ? event.currentTarget
                : showsFocusOf(event.target);
            if (!focusVisible && shown) setFocusVisible(isFocusVisible(shown));
            onKeyDown?.(event);
          },
          onKeyUp: (event: KeyboardEvent<HTMLDivElement>) => {
            const shown =
              event.target === event.currentTarget
                ? event.currentTarget
                : showsFocusOf(event.target);
            if (!focusVisible && shown) setFocusVisible(isFocusVisible(shown));
            onKeyUp?.(event);
          },
        }
      : {};
  // Consumer handlers stay in `rest`; when interactive or focusable they are wrapped here.
  const handlers = interactive
    ? {
        ...focusHandlers,
        onPointerEnter: (event: PointerEvent<HTMLDivElement>) => {
          if (event.pointerType === 'mouse') setHovered(true);
          onPointerEnter?.(event);
        },
        onPointerLeave: (event: PointerEvent<HTMLDivElement>) => {
          setHovered(false);
          onPointerLeave?.(event);
        },
      }
    : focusHandlers;

  // A focusable card (an `asChild` link or a `tabIndex` card) draws the token
  // focus ring instead of the browser default; on the card itself it follows
  // the folded corner and the tilt. The outline is only set while
  // keyboard-focused; otherwise it is left to the UA (and the consumer's own
  // styles), so a card that becomes `:focus-visible` later (mouse focus, then a
  // key press) still shows the browser's ring instead of none.
  const focusStyle: CSSProperties =
    (interactive || focusable) && focusVisible
      ? {
          outline: `${FOCUS_RING_WIDTH}px solid ${c.focus.ring}`,
          outlineOffset: tokens.sys.spacing.xs,
        }
      : {};
  // A slotted link must not look like inline text.
  const linkStyle: CSSProperties = asChild
    ? { textDecoration: 'none', cursor: 'pointer', ...focusStyle }
    : focusStyle;

  const rootStyle: CSSProperties = paper
    ? {
        ...paperStyle({ variant: paper, tone, tilt, fastener }),
        ...linkStyle,
        ...interactiveStyle,
        ...style,
      }
    : {
        // Scopes the `SketchSurface` (`z-index: -1`) to this card so an opaque
        // ancestor can't paint over it (see `sketchHostStyle`).
        ...sketchHostStyle,
        ...cardBodyStyle,
        padding: card.padding,
        // Matches the sketch corners, so the focus ring follows them too (as on gh-card).
        borderRadius: card.radius,
        // Pivot from the top edge like paper cards, so a lift swings from the fastener.
        ...(fastener !== 'none' ? { transformOrigin: '50% 0' } : {}),
        ...linkStyle,
        ...interactiveStyle,
        ...style,
      };

  const surface = paper ? null : (
    <SketchSurface
      drawable={drawable}
      width={size.width}
      height={size.height}
      strokeColor={linkCard && hovered ? c.stroke.hover : c.stroke.default}
      strokeWidth={STROKE_WIDTH}
      fillColor={fill === 'solid' ? c.bg.default : c.bg.muted}
      fillRendering={fill === 'solid' ? 'fill' : 'stroke'}
      fillStrokeWidth={toPx(tokens.sys.border.width.thin)}
    />
  );
  const marginLine =
    paper === 'lined' ? (
      <span aria-hidden="true" data-card-margin-line="" style={linedMarginStyle} />
    ) : null;

  // First, so a fastener lies over the edge as it lies over the paper.
  const edge = paper ? (
    <span aria-hidden="true" data-card-edge="" style={paperEdgeLayerStyle} />
  ) : null;

  const stretch = useMemo<CardStretchValue>(
    () => ({ link: titleLink, ring: titleLink !== null && focusVisible, count: links.length }),
    [titleLink, focusVisible, links.length],
  );
  const provideLink = (tree: ReactNode) => (
    <CardLinkContext.Provider value={linkContext}>
      <CardStretchContext.Provider value={stretch}>{tree}</CardStretchContext.Provider>
    </CardLinkContext.Provider>
  );

  if (asChild) {
    // A non-link root (`<article>`) can hold a CardLink too.
    return provideLink(
      <Slot ref={paper ? paperRef : ref} style={rootStyle} {...rest} {...handlers}>
        {edge}
        {mark}
        {surface}
        <Slottable>{children}</Slottable>
        {marginLine}
      </Slot>,
    );
  }

  // One element tree for every variant: decorative layers sit in fixed slots, so
  // switching `variant` never remounts the children (their state and focus survive).
  return (
    <div ref={paper ? paperRef : ref} style={rootStyle} {...rest} {...handlers}>
      {edge}
      {mark}
      {surface}
      {provideLink(children)}
      {marginLine}
    </div>
  );
});

interface CardLinkContextValue {
  /** Make `link` the card's link; returns the function that lets it go. */
  register: (link: HTMLAnchorElement) => () => void;
  /** Whether `node` is inside the card's DOM (a portaled CardLink is not). */
  contains: (node: Node) => boolean;
}

const CardLinkContext = createContext<CardLinkContextValue | null>(null);

interface CardStretchValue {
  /** The card's sole CardLink, stretched over it; null with none or several. */
  link: HTMLAnchorElement | null;
  /** Whether the card is drawing the focus ring for that link. */
  ring: boolean;
  /** How many CardLinks have registered with the card. */
  count: number;
}

const CardStretchContext = createContext<CardStretchValue>({ link: null, ring: false, count: 0 });

/** Covers the card: its containing block is the card root (`position: relative`). */
const overlayStyle: CSSProperties = { position: 'absolute', inset: 0 };

/**
 * Anchor props, without `dangerouslySetInnerHTML`: the overlay is a child of
 * the anchor, which React forbids next to it.
 */
export type CardLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'dangerouslySetInnerHTML'
>;

/**
 * The link of a {@link Card}, named by its own text, whose area covers the
 * whole card (GHD-83), like a `gh-card` whose title holds its link. Put it in
 * the card's heading:
 *
 * ```tsx
 * <Card>
 *   <h3><CardLink href="/docs">Docs</CardLink></h3>
 *   <p>…</p>
 * </Card>
 * ```
 *
 * A screen reader's link list reads the heading alone, where an `asChild`
 * link is named by every word on the card. Every point of the card follows
 * the link, new-tab clicks included: an `aria-hidden` span inside the link
 * covers the card. As the card's sole link it takes the text colour around it, and the card
 * hovers, lifts and draws its focus ring as an `asChild` card does. As the
 * link covers the card, its other text cannot be selected, and another
 * control in it needs `position: relative` and a `z-index` (such as 1) to sit
 * above the link and take its own clicks. Don't position the link, the
 * heading or anything else between the card and the link (`position:
 * relative`): the
 * link's area would cover that box instead of the card. A card stretches only a
 * sole CardLink: with two, neither covers it. Outside a Card (or portaled out
 * of one) it is a plain link, with no overlay and its own focus outline.
 */
export const CardLink = forwardRef<HTMLAnchorElement, CardLinkProps>(function CardLink(
  { children, style, ...rest },
  forwardedRef,
) {
  const context = useContext(CardLinkContext);
  const stretch = useContext(CardStretchContext);
  const [node, setNode] = useState<HTMLAnchorElement | null>(null);
  // Without an href it is no link: it covers nothing and the card stays still,
  // as a gh-card stretches only an `<a href>`.
  const linked = rest.href != null;
  const card = linked ? context : null;
  useEffect(() => (node && card ? card.register(node) : undefined), [node, card]);
  // Stretched only as the card's sole link, inside the card.
  const stretched = card !== null && node !== null && stretch.link === node;
  // Styled as the card's title: the stretched link, or, before any link has
  // registered (the server-rendered title), one assumed to be. A portaled
  // link, or one of several, stays a plain link, as gh-card leaves them.
  const titled =
    card !== null && (stretched || (stretch.count === 0 && (node === null || card.contains(node))));
  // Stable, so a rerender does not call the consumer's callback ref again.
  const ref = useMemo(() => mergeRefs(setNode, forwardedRef), [forwardedRef]);
  return (
    <a
      ref={ref}
      style={{
        // The card's link takes the title's colour; any other keeps the
        // browser's colour and underline.
        ...(titled ? { color: 'inherit', textDecoration: 'none' } : {}),
        // While the card draws the ring, following its corners and tilt, the
        // link draws none; otherwise it keeps its own.
        ...(stretched && stretch.ring ? { outline: 'none' } : {}),
        ...style,
      }}
      {...rest}
    >
      {children}
      {stretched && <span aria-hidden="true" data-card-link-overlay="" style={overlayStyle} />}
    </a>
  );
});
