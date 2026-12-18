/**
 * GHD-137: checks for high contrast mode (forced colors). Browsers repaint text
 * and backgrounds in that mode, but not SVG `fill` and `stroke`, so every
 * hand-drawn paint must already be a CSS system colour.
 *
 * `apps/storybook-web-components/src/forcedColors.ts` is a copy; keep them equal.
 */
export type SystemColor =
  | 'Canvas'
  | 'CanvasText'
  | 'GrayText'
  | 'Highlight'
  | 'HighlightText'
  | 'LinkText';

const SYSTEM_COLORS: SystemColor[] = [
  'Canvas',
  'CanvasText',
  'GrayText',
  'Highlight',
  'HighlightText',
  'LinkText',
];

/** The computed value of a system colour in the palette the browser forces. */
export function systemColor(name: SystemColor): string {
  const probe = document.createElement('span');
  probe.style.forcedColorAdjust = 'none';
  probe.style.color = name;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

/** Every rendered element under `root`, open shadow roots included. */
export function rendered(root: ParentNode): Element[] {
  return [...root.querySelectorAll('*')].flatMap((element) => {
    const { width, height } = element.getBoundingClientRect();
    const self = width + height > 0 ? [element] : [];
    return [...self, ...(element.shadowRoot ? rendered(element.shadowRoot) : [])];
  });
}

const isPainted = (color: string): boolean =>
  color !== 'none' && color !== 'transparent' && !/^rgba\(.*, 0\)$/.test(color);

/** SVG paints that are not a system colour, as `<element> <property> <value>`. */
export function paintsOutsidePalette(root: ParentNode): string[] {
  const palette = new Set(SYSTEM_COLORS.map(systemColor));
  return rendered(root)
    .filter((element) => element instanceof SVGGeometryElement)
    .flatMap((element) => {
      const style = getComputedStyle(element);
      return (['fill', 'stroke'] as const)
        .filter((property) => isPainted(style[property]) && !palette.has(style[property]))
        .map(
          (property) =>
            `${element.tagName}.${element.getAttribute('class') ?? ''} ${property} ${style[property]}`,
        );
    });
}

/**
 * Text in HighlightText that the browser still adjusts. It draws such text on a
 * Canvas-coloured plate, which hides it, so it needs `forced-color-adjust: none`.
 */
export function textLostOnBackplate(root: ParentNode): string[] {
  const onHighlight = systemColor('HighlightText');
  return rendered(root)
    .filter((element) =>
      [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      ),
    )
    .filter((element) => {
      const style = getComputedStyle(element);
      return style.color === onHighlight && style.forcedColorAdjust !== 'none';
    })
    .map((element) => element.textContent?.trim() ?? '');
}

/** The colour of the ring drawn around `element`, or `null` when none shows. */
export function ringColor(element: Element): string | null {
  const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(element);
  const shows =
    outlineStyle !== 'none' && Number.parseFloat(outlineWidth) > 0 && isPainted(outlineColor);
  return shows ? outlineColor : null;
}

/** How far the ring of `element` starts inside its border box, in px. */
export function ringInset(element: Element): number {
  const { outlineOffset, outlineWidth } = getComputedStyle(element);
  return -Number.parseFloat(outlineOffset) - Number.parseFloat(outlineWidth);
}

/**
 * Whether the dashes of a dashed outline show on `path`. A hand-drawn outline is
 * many short paths and the pattern restarts on each, so a dash has to end before
 * the path does. Round caps lengthen each dash by the stroke width.
 */
export function showsDashes(path: SVGGeometryElement): boolean {
  const style = getComputedStyle(path);
  if (style.strokeDasharray === 'none') {
    return false;
  }
  const [dash = 0, gap = dash] = style.strokeDasharray.split(/[\s,]+/).map(Number.parseFloat);
  const caps = style.strokeLinecap === 'butt' ? 0 : Number.parseFloat(style.strokeWidth);
  return dash + caps < path.getTotalLength() && gap > caps;
}
