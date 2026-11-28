import { rectangle } from '@ghds/sketch-core';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  type LineBox,
  measureLineBoxes,
  sameLineBoxes,
  wrappingAncestor,
} from '../lib/lineBoxes.js';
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

/** Return value of {@link useInlineSketch}. */
export interface UseInlineSketchResult<E extends Element> {
  /** Attach to the inline element whose line boxes are highlighted. */
  readonly ref: (node: E | null) => void;
  /**
   * Attach to the decorative `<svg>`. It must be absolutely positioned at the
   * host's `left: 0; top: 0`. Line boxes are mapped into its local coordinate
   * space (through its screen CTM, so ancestor transforms are undone), and its
   * origin does not depend on its size, so drawing never feeds back into the
   * next measurement.
   */
  readonly surfaceRef: (node: SVGSVGElement | null) => void;
  /** Hachure stroke `d` strings — one fill per line box, never an outline. */
  readonly fillPaths: readonly string[];
  /** Extent of all line boxes from the surface origin (for the svg size). */
  readonly extent: { readonly width: number; readonly height: number };
}

const NO_LINES: readonly LineBox[] = [];

/**
 * Hand-drawn highlighter geometry for an **inline** element (`<mark>`), which
 * may wrap across lines.
 *
 * A `ResizeObserver` reports 0×0 for non-replaced inline boxes, so this hook
 * reads the element's line boxes with `getClientRects()` instead — one rect per
 * line fragment — maps them into the svg's local space, and paints a hachure
 * fill into each, with the rectangle's outline dropped (the `gh-marker` look).
 * It re-measures after every render and whenever the block that wraps the text
 * resizes or web fonts finish loading.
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
    const next = measureLineBoxes(host, surfaceNode.current);
    setLines((prev) => (sameLineBoxes(prev, next) ? prev : next));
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
    // The inline host's own box is never observed as resizing — nor is an
    // inline ancestor like <em> or <a>; the block that wraps the lines is.
    const block = wrappingAncestor(host);
    if (block !== null) {
      observer?.observe(block);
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
