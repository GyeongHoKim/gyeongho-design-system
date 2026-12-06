/**
 * axe configuration for text drawn on a sketch fill (GHD-106).
 *
 * The React `SketchSurface` paints a fill as a `z-index: -1` SVG inside its
 * host, which is a stacking context. axe-core 4.12 sorts that SVG behind the
 * page background, so it measures text on a fill against the page: white on
 * #faf9f7, a false 1.05:1 failure.
 *
 * The checks below measure the contrast axe should have measured: the text's
 * computed color against the fill the host actually paints, with the same
 * WCAG AA thresholds (4.5:1, 3:1 for large text). That result decides text on
 * a fill whichever way axe's own check went, since axe can pass dark text on a
 * dark fill as wrongly as it fails light text on one. It applies only to text
 * whose nearest painted ancestor is a host whose sketch fill covers the box
 * (marked with `data-ghds-sketch-fill` by SketchSurface, only for region
 * fills). Text on a line-based fill such as Card's hachure, where the page
 * shows between the lines, and content with its own CSS background inside a
 * filled host, for example a custom box inside a Modal, are left to axe's own
 * measurement.
 * An empty `<input>` or `<textarea>` with a non-empty `placeholder` shows that
 * hint instead of its value, so while `:placeholder-shown` matches, the
 * `::placeholder` color and opacity are what get measured (GHD-108). axe never
 * measures placeholders, so a placeholder color this check cannot convert fails
 * instead of being left to axe.
 * `@ghds/tokens` (COMP_PAIRS) additionally validates every pairing the
 * components draw by default.
 */

const SKETCH_FILL_HOST_ATTRIBUTE = 'data-ghds-sketch-fill';

/** WCAG 2.1 AA minimum contrast ratios. */
const NORMAL_TEXT_RATIO = 4.5;
const LARGE_TEXT_RATIO = 3;

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** A 0–1 number, or a percentage of 1 (`54%` → 0.54); 1 when absent. */
function parseFraction(value: string | undefined): number {
  if (value === undefined) {
    return 1;
  }
  return value.endsWith('%') ? Number.parseFloat(value) / 100 : Number.parseFloat(value);
}

/**
 * Parses a computed `rgb()`/`rgba()` color, or `color(srgb …)` (Firefox's
 * default placeholder and Chromium's `color-mix()` results compute to it);
 * null for any other color space.
 */
function parseColor(value: string): Rgba | null {
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(
    value.trim(),
  );
  if (rgb) {
    const [, r, g, b, alpha] = rgb;
    return { r: Number(r), g: Number(g), b: Number(b), a: parseFraction(alpha) };
  }
  const srgb =
    // Channels may be serialized with an exponent, e.g. 1e-05.
    /^color\(\s*srgb\s+(-?[\d.]+(?:e[-+]?\d+)?%?)\s+(-?[\d.]+(?:e[-+]?\d+)?%?)\s+(-?[\d.]+(?:e[-+]?\d+)?%?)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i.exec(
      value.trim(),
    );
  if (srgb) {
    const [, r, g, b, alpha] = srgb;
    // Channels are 0–1 (or 0–100%); scale them to the 0–255 of rgb(). A computed
    // color() keeps out-of-range components, which the display clips, so clip them
    // here too. (Clipping matches the screen for neutral colors; a chromatic
    // out-of-gamut color is gamut-mapped, which may paint a different sRGB color.)
    // The three channel groups always match, but the regex types them as optional.
    const channel = (part: string | undefined): number =>
      Math.min(1, Math.max(0, parseFraction(part ?? '0'))) * 255;
    return { r: channel(r), g: channel(g), b: channel(b), a: parseFraction(alpha) };
  }
  return null;
}

/** True when the element paints its own background behind its content. */
function paintsBackground(element: Element): boolean {
  const style = getComputedStyle(element);
  if (style.backgroundImage !== 'none') {
    return true;
  }
  const color = parseColor(style.backgroundColor);
  return color === null || color.a > 0;
}

function relativeLuminance({ r, g, b }: Rgba): number {
  const channel = (value: number): number => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(foreground: Rgba, background: Rgba): number {
  // A translucent foreground is seen blended over the fill.
  const blended: Rgba = {
    r: foreground.r * foreground.a + background.r * (1 - foreground.a),
    g: foreground.g * foreground.a + background.g * (1 - foreground.a),
    b: foreground.b * foreground.a + background.b * (1 - foreground.a),
    a: 1,
  };
  const l1 = relativeLuminance(blended);
  const l2 = relativeLuminance(background);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** WCAG large text: at least 18pt (24px), or 14pt (18.66px) bold. */
function isLargeText(style: CSSStyleDeclaration): boolean {
  const size = Number.parseFloat(style.fontSize);
  const weight = Number.parseInt(style.fontWeight, 10);
  return size >= 24 || (size >= 18.66 && weight >= 700);
}

/** The opaque color the host's own sketch surface fills with, if any. */
function fillColorOf(host: Element): Rgba | null {
  const path = host.querySelector(':scope > svg[aria-hidden="true"] path[fill]:not([fill="none"])');
  if (!path) {
    return null;
  }
  const color = parseColor(getComputedStyle(path).fill);
  return color !== null && color.a === 1 ? color : null;
}

/** The sketch-filled host the node's text sits directly on, if any. */
function sketchFillHostOf(node: Element): Element | null {
  for (let element: Element | null = node; element; element = element.parentElement) {
    if (element.hasAttribute(SKETCH_FILL_HOST_ATTRIBUTE)) {
      return element;
    }
    if (paintsBackground(element)) {
      return null;
    }
  }
  return null;
}

function opacityOf(element: Element): number {
  return parseOpacity(getComputedStyle(element).opacity);
}

/**
 * CSS opacity between the fill and the text (`node` up to, not including,
 * `host`), or `null` when the host or an ancestor is translucent: the fill
 * then blends with the page too, which this check does not measure.
 */
function textOpacityOn(node: Element, host: Element): number | null {
  let opacity = 1;
  for (let element: Element | null = node; element; element = element.parentElement) {
    if (element === host) {
      break;
    }
    opacity *= opacityOf(element);
  }
  for (let element: Element | null = host; element; element = element.parentElement) {
    if (opacityOf(element) < 1) {
      return null;
    }
  }
  return opacity;
}

/** True for an empty text field, which shows its placeholder instead of a value. */
function showsPlaceholder(node: Element): boolean {
  const isTextField = node.localName === 'input' || node.localName === 'textarea';
  // Firefox matches :placeholder-shown for placeholder="", which paints no text.
  const hasHint = (node.getAttribute('placeholder') ?? '').trim() !== '';
  return isTextField && hasHint && node.matches(':placeholder-shown');
}

function parseOpacity(value: string): number {
  const opacity = Number.parseFloat(value);
  return Number.isNaN(opacity) ? 1 : opacity;
}

/**
 * The node's contrast against the sketch fill it is drawn on: `true` when it
 * meets AA, `false` when it does not (or it is a placeholder whose color it
 * cannot convert), `null` when it is not on a sketch fill or its text cannot
 * be measured, which leaves it to axe's own check.
 */
export function contrastOnSketchFill(node: Element): boolean | null {
  const host = sketchFillHostOf(node);
  const fill = host ? fillColorOf(host) : null;
  if (!host || !fill) {
    return null;
  }
  const style = getComputedStyle(node);
  const placeholder = showsPlaceholder(node) ? getComputedStyle(node, '::placeholder') : null;
  const foreground = parseColor((placeholder ?? style).color);
  if (!foreground && placeholder) {
    // axe never measures ::placeholder, so leaving it to axe would pass it unmeasured.
    return false;
  }
  const opacity = textOpacityOn(node, host);
  if (!foreground || opacity === null) {
    return null;
  }
  const placeholderOpacity = placeholder ? parseOpacity(placeholder.opacity) : 1;
  // A placeholder can set its own font size or weight, so classify its own typography.
  const required = isLargeText(placeholder ?? style) ? LARGE_TEXT_RATIO : NORMAL_TEXT_RATIO;
  const alpha = foreground.a * opacity * placeholderOpacity;
  return contrastRatio({ ...foreground, a: alpha }, fill) >= required;
}

export const sketchFillContrastConfig = {
  checks: [
    {
      id: 'ghds-contrast-on-sketch-fill',
      evaluate: (node: Element): boolean => contrastOnSketchFill(node) === true,
      metadata: {
        impact: 'serious',
        messages: {
          pass: 'Text meets WCAG AA contrast against the sketch fill it is drawn on',
          fail: 'Text is not drawn directly on a sketch fill',
        },
      },
    },
    {
      // axe's own check can also *pass* text on a fill by mistake, e.g. dark
      // text on a dark fill measured against the light page. As a `none`
      // check, this fails such text whatever the `any` checks report.
      id: 'ghds-low-contrast-on-sketch-fill',
      evaluate: (node: Element): boolean => contrastOnSketchFill(node) === false,
      metadata: {
        impact: 'serious',
        messages: {
          pass: 'Text does not lack contrast against a sketch fill',
          fail: 'Text lacks WCAG AA contrast against the sketch fill it is drawn on',
        },
      },
    },
  ],
  rules: [
    {
      id: 'color-contrast',
      any: ['color-contrast', 'ghds-contrast-on-sketch-fill'],
      none: ['ghds-low-contrast-on-sketch-fill'],
    },
  ],
};
