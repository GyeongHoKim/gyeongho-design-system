/**
 * Line-box geometry for inline highlights (GHD-85).
 *
 * `getClientRects()` returns one viewport-space, axis-aligned rect per line
 * fragment of an inline element. The highlight is drawn in a decorative `<svg>`
 * that may itself be scaled or rotated by an ancestor's CSS transform, so those
 * rects are mapped into the svg's **local** coordinate space through its screen
 * CTM. The CTM's translation is where the svg's own origin lands on screen,
 * which does not depend on the svg's size — so drawing into it can never move
 * what is measured next (no feedback loop).
 *
 * Mirrored in `@ghds/web-components` (`src/line-boxes.ts`); keep them in sync.
 */

/** One line box, in the drawing surface's local coordinates. */
export interface LineBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The 2D affine part of a `DOMMatrix` (`x' = a·x + c·y + e`, `y' = b·x + d·y + f`). */
export interface Affine {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}

/** Axis-aligned client rect (the subset of `DOMRect` used here). */
export interface ClientBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Relative tolerance below which a matrix is treated as singular. */
const SINGULAR = 1e-6;

/**
 * Map an axis-aligned client rect back into local space through `m`
 * (local → client).
 *
 * The client rect is the bounding box of a local rect after `m`. Its centre
 * maps back exactly through `m⁻¹`; its half-extents satisfy
 * `hx = |a|·w + |c|·h`, `hy = |b|·w + |d|·h`, which is solved for the local
 * half-size `(w, h)`. That is exact for any scale, flip, or rotation that is
 * not (close to) an odd multiple of 45°, where the system is singular; there
 * the bounding box of the four inverse-mapped corners is used instead.
 */
export function toLocalBox(rect: ClientBox, m: Affine): LineBox {
  const det = m.a * m.d - m.b * m.c;
  const scale = Math.abs(m.a) + Math.abs(m.b) + Math.abs(m.c) + Math.abs(m.d);
  if (Math.abs(det) <= SINGULAR * scale * scale) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const inv = (x: number, y: number): [number, number] => {
    const dx = x - m.e;
    const dy = y - m.f;
    return [(m.d * dx - m.c * dy) / det, (m.a * dy - m.b * dx) / det];
  };
  const [cx, cy] = inv(rect.left + rect.width / 2, rect.top + rect.height / 2);
  const hx = rect.width / 2;
  const hy = rect.height / 2;
  const aa = Math.abs(m.a);
  const ab = Math.abs(m.b);
  const ac = Math.abs(m.c);
  const ad = Math.abs(m.d);
  const absDet = aa * ad - ac * ab;
  let w = Number.NaN;
  let h = Number.NaN;
  if (Math.abs(absDet) > SINGULAR * scale * scale) {
    w = (ad * hx - ac * hy) / absDet;
    h = (aa * hy - ab * hx) / absDet;
  }
  if (!(w >= 0 && h >= 0)) {
    const corners = [
      inv(rect.left, rect.top),
      inv(rect.left + rect.width, rect.top),
      inv(rect.left, rect.top + rect.height),
      inv(rect.left + rect.width, rect.top + rect.height),
    ];
    w = Math.max(...corners.map(([x]) => Math.abs(x - cx)));
    h = Math.max(...corners.map(([, y]) => Math.abs(y - cy)));
  }
  return { x: cx - w, y: cy - h, width: 2 * w, height: 2 * h };
}

/**
 * The line boxes of an inline `host`, in `surface`'s local coordinates and
 * rounded to whole pixels. Uses the surface's screen CTM when the platform
 * provides one, and otherwise (e.g. jsdom) a plain translation by the
 * surface's on-screen position.
 */
export function measureLineBoxes(host: Element, surface: SVGGraphicsElement | null): LineBox[] {
  let rects: ClientBox[] = Array.from(host.getClientRects()).filter(
    (r) => r.width > 0 && r.height > 0,
  );
  if (rects.length === 0) {
    const box = host.getBoundingClientRect();
    rects = box.width > 0 && box.height > 0 ? [box] : [];
  }
  const ctm = typeof surface?.getScreenCTM === 'function' ? surface.getScreenCTM() : null;
  const origin = ctm === null ? (surface ?? host).getBoundingClientRect() : null;
  return rects.map((r) => {
    const local =
      ctm !== null
        ? toLocalBox(r, ctm)
        : {
            x: r.left - (origin?.left ?? 0),
            y: r.top - (origin?.top ?? 0),
            width: r.width,
            height: r.height,
          };
    return {
      x: Math.round(local.x),
      y: Math.round(local.y),
      width: Math.round(local.width),
      height: Math.round(local.height),
    };
  });
}

/** Whether two line-box lists are identical (state only changes when not). */
export function sameLineBoxes(a: readonly LineBox[], b: readonly LineBox[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (l, i) =>
        l.x === b[i]?.x && l.y === b[i]?.y && l.width === b[i]?.width && l.height === b[i]?.height,
    )
  );
}

/** Parent in the flat tree: a slotted node's slot, else its parent or shadow host. */
function flatParent(el: Element): Element | null {
  if (el.assignedSlot !== null) {
    return el.assignedSlot;
  }
  if (el.parentElement !== null) {
    return el.parentElement;
  }
  const root = el.parentNode;
  return root instanceof ShadowRoot ? root.host : null;
}

/**
 * The nearest flat-tree ancestor that lays out the inline host's lines — the
 * first one that is not itself an inline (or `display: contents`) box. Inline
 * boxes never report a resize, so this is the element to observe for reflow.
 */
export function wrappingAncestor(el: Element): Element | null {
  let node = flatParent(el);
  while (node !== null) {
    const display = getComputedStyle(node).display;
    if (display !== 'inline' && display !== 'contents' && !display.startsWith('ruby')) {
      return node;
    }
    node = flatParent(node);
  }
  return null;
}
