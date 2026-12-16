import { rendered, systemColor } from './forcedColors';

type Rgba = readonly [red: number, green: number, blue: number, alpha: number];

function parse(color: string): Rgba {
  const [red = 0, green = 0, blue = 0, alpha = 1] = (color.match(/[\d.]+/g) ?? []).map(Number);
  return [red, green, blue, alpha];
}

function luminance(color: Rgba): number {
  const [red = 0, green = 0, blue = 0] = color.slice(0, 3).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The colour painted right behind the centre of `label`: a CSS background or an SVG fill. */
function colorBehind(label: Element): string {
  const box = label.getBoundingClientRect();
  const layers = document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  for (const layer of layers) {
    const { backgroundColor, fill } = getComputedStyle(layer);
    const color = layer instanceof SVGGeometryElement ? fill : backgroundColor;
    if (color !== 'none' && parse(color)[3] > 0) {
      return color;
    }
  }
  throw new Error('nothing is painted behind the label');
}

/** The WCAG contrast of every text under `root` with what is painted behind it. */
export function labelContrasts(root: HTMLElement): { text: string; contrast: number }[] {
  // The hand-drawn layers let the pointer through, which would hide them from the hit test.
  const hittable = document.createElement('style');
  hittable.textContent = '* { pointer-events: auto !important; }';
  document.head.append(hittable);
  const forced = matchMedia('(forced-colors: active)').matches;
  const labels = rendered(root).filter((element) =>
    [...element.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    ),
  );
  const result = labels.map((label) => {
    const { color, forcedColorAdjust } = getComputedStyle(label);
    // In forced colors mode the browser draws adjusted text on a plate in the page colour.
    const behind =
      forced && forcedColorAdjust !== 'none' ? systemColor('Canvas') : colorBehind(label);
    const [darker = 0, lighter = 0] = [luminance(parse(color)), luminance(parse(behind))].sort(
      (a, b) => a - b,
    );
    return {
      text: label.textContent?.trim() ?? '',
      contrast: (lighter + 0.05) / (darker + 0.05),
    };
  });
  hittable.remove();
  return result;
}
