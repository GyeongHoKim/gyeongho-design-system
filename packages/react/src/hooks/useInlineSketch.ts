import { rectangle } from '@ghds/sketch-core';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { randomSeed } from './useSketch.js';

/**
 * Geometry inputs to {@link useInlineSketch}. Every numeric here is a *design
 * value* and must come from `@ghds/tokens` (`sys.sketch.*` / `comp.*.sketch.*`).
 */
export interface UseInlineSketchParams {
  /** Point-jitter magnitude. From `tokens.comp.*.sketch.roughness`. */
  roughness: number;
  /** Edge bowing. From `tokens.comp.*.sketch.bowing`. */
  bowing: number;
  /** Gap between hachure lines. From `tokens.sys.sketch.hachureGap`. */
  hachureGap: number;
  /** Hachure angle (deg). From `tokens.sys.sketch.hachureAngle`. */
  hachureAngle: number;
}

/** One line box of the inline host, relative to the drawing surface origin. */
interface LineBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Return value of {@link useInlineSketch}. */
export interface UseInlineSketchResult<E extends Element> {
  /** Attach to the inline element whose line boxes are highlighted. */
  readonly ref: (node: E | null) => void;
  /**
   * Attach to the decorative `<svg>`. It must be absolutely positioned at the
   * host's `left: 0; top: 0`; its on-screen origin is what line boxes are
   * measured against, so the paths land on the text wherever the browser puts
   * the containing block of a multi-line inline element.
   */
  readonly surfaceRef: (node: SVGSVGElement | null) => void;
  /** Hachure stroke `d` strings — one fill per line box, never an outline. */
  readonly fillPaths: readonly string[];
  /** Extent of all line boxes from the surface origin (for the svg size). */
  readonly extent: { readonly width: number; readonly height: number };
}

const NO_LINES: readonly LineBox[] = [];

function sameLines(a: readonly LineBox[], b: readonly LineBox[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (l, i) =>
        l.x === b[i]?.x && l.y === b[i]?.y && l.width === b[i]?.width && l.height === b[i]?.height,
    )
  );
}

/**
 * Hand-drawn highlighter geometry for an **inline** element (`<mark>`), which
 * may wrap across lines.
 *
 * A `ResizeObserver` reports 0×0 for non-replaced inline boxes, so this hook
 * reads the element's line boxes with `getClientRects()` instead — one rect per
 * line fragment — and paints a hachure fill into each, with the rectangle's
 * outline dropped (the `gh-marker` look). It re-measures after every render and
 * whenever the surrounding block resizes or web fonts finish loading.
 *
 * The seed is fixed once per instance (GHD-45); line `i` uses `seed + i`, so
 * the geometry is deterministic and only regenerates when a line box changes.
 */
export function useInlineSketch<E extends Element = HTMLElement>(
  params: UseInlineSketchParams,
): UseInlineSketchResult<E> {
  const { roughness, bowing, hachureGap, hachureAngle } = params;
  const seed = useMemo(randomSeed, []);
  const hostRef = useRef<E | null>(null);
  const surfaceNode = useRef<SVGSVGElement | null>(null);
  const [lines, setLines] = useState<readonly LineBox[]>(NO_LINES);

  const measure = useCallback(() => {
    const host = hostRef.current;
    if (host === null) {
      return;
    }
    const origin = (surfaceNode.current ?? host).getBoundingClientRect();
    let rects = Array.from(host.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    if (rects.length === 0) {
      const box = host.getBoundingClientRect();
      rects = box.width > 0 && box.height > 0 ? [box] : [];
    }
    const next = rects.map((r) => ({
      x: Math.round(r.left - origin.left),
      y: Math.round(r.top - origin.top),
      width: Math.round(r.width),
      height: Math.round(r.height),
    }));
    setLines((prev) => (sameLines(prev, next) ? prev : next));
  }, []);

  const ref = useCallback((node: E | null) => {
    hostRef.current = node;
  }, []);

  const surfaceRef = useCallback((node: SVGSVGElement | null) => {
    surfaceNode.current = node;
  }, []);

  // Content, props or layout may have moved the line boxes; state only changes
  // when a box actually did, so this never loops.
  useLayoutEffect(() => {
    measure();
  });

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (host === null) {
      return;
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(host);
    if (host.parentElement !== null) {
      // The inline host's own box is never observed as resizing; its block is.
      observer?.observe(host.parentElement);
    }
    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    fonts?.addEventListener?.('loadingdone', measure);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      fonts?.removeEventListener?.('loadingdone', measure);
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  const fillPaths = useMemo(
    () =>
      lines.flatMap(
        (line, i) =>
          rectangle(line.x, line.y, line.width, line.height, {
            seed: (seed + i) >>> 0,
            roughness,
            bowing,
            fillStyle: 'hachure',
            hachureGap,
            hachureAngle,
          }).fillPaths,
      ),
    [lines, seed, roughness, bowing, hachureGap, hachureAngle],
  );

  const extent = useMemo(
    () => ({
      width: Math.max(0, ...lines.map((l) => l.x + l.width)),
      height: Math.max(0, ...lines.map((l) => l.y + l.height)),
    }),
    [lines],
  );

  return { ref, surfaceRef, fillPaths, extent };
}
