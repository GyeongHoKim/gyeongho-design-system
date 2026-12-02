/**
 * axe configuration for text drawn on a sketch fill (GHD-106).
 *
 * The React `SketchSurface` paints a fill as a `z-index: -1` SVG inside its
 * host, which is a stacking context. axe-core 4.12 sorts that SVG behind the
 * page background, so it measures text on a fill against the page: white on
 * #faf9f7, a false 1.05:1 failure. Every text/fill pairing a component draws
 * is validated in `@ghds/tokens` (COMP_PAIRS) instead.
 *
 * The check below is added to color-contrast's `any` list, so a node passes
 * when either the contrast check or this one passes. It passes only text whose
 * nearest painted ancestor is a host whose sketch fill covers the box (marked
 * with `data-ghds-sketch-fill` by SketchSurface, only for region fills). Text
 * on a line-based fill such as Card's hachure, where the page shows between
 * the lines, is measured against the page as usual. Content with its own CSS
 * background inside such a host, for example a custom box inside a Modal, is
 * still measured normally.
 */

const SKETCH_FILL_HOST_ATTRIBUTE = 'data-ghds-sketch-fill';

/** True when the element paints its own background behind its content. */
function paintsBackground(element: Element): boolean {
  const style = getComputedStyle(element);
  if (style.backgroundImage !== 'none') {
    return true;
  }
  const color = style.backgroundColor;
  return color !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(color);
}

/** axe check: passes when the node's text sits directly on a sketch fill. */
function isOnSketchFill(node: Element): boolean {
  for (let element: Element | null = node; element; element = element.parentElement) {
    if (element.hasAttribute(SKETCH_FILL_HOST_ATTRIBUTE)) {
      return true;
    }
    if (paintsBackground(element)) {
      return false;
    }
  }
  return false;
}

export const sketchFillContrastConfig = {
  checks: [
    {
      id: 'ghds-on-sketch-fill',
      evaluate: isOnSketchFill,
      metadata: {
        impact: 'serious',
        messages: {
          pass: 'Text is drawn on a sketch fill; its color pairing is validated in @ghds/tokens',
          fail: 'Text is not drawn directly on a sketch fill',
        },
      },
    },
  ],
  rules: [{ id: 'color-contrast', any: ['color-contrast', 'ghds-on-sketch-fill'] }],
};
