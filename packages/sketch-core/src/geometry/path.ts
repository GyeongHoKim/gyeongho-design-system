import { fill } from '../fillers/fill.js';
import { mulberry32 } from '../prng.js';
import { quantize } from '../serialize.js';
import type { Point, SketchDrawable, SketchOptions } from '../types.js';
import { polylinePaths } from './double-line.js';
import { isElevated, offsetPoints, shadowRng } from './elevation.js';

/** Target edge length (px) when flattening a curve into line segments. */
const SEGMENT_LENGTH = 10;
/** Cap on segments per curve so a pathological control polygon can't explode. */
const MAX_CURVE_SEGMENTS = 256;
/** Angular step (rad) when flattening an elliptical arc. */
const ARC_SEGMENT_ANGLE = Math.PI / 8;

/** One parsed SVG path command: its letter plus already-collected operands. */
interface PathCommand {
  key: string;
  data: number[];
}

/** A flattened subpath: a polyline plus whether it is closed (a `Z`/`z`). */
export interface Subpath {
  points: Point[];
  closed: boolean;
}

const SEP = /^[\s,]+/;
const NUMBER = /^[+-]?(?:\d*\.\d+|\d+\.?)(?:[eE][+-]?\d+)?/;
const FLAG = /^[01]/;
const PARAM_COUNT: Record<string, number> = {
  m: 2,
  l: 2,
  h: 1,
  v: 1,
  c: 6,
  s: 4,
  q: 4,
  t: 2,
  a: 7,
  z: 0,
};

/**
 * Parse an SVG path `d` string into commands, keeping each one's
 * absolute/relative letter. Handles every standard command (`M L H V C S Q T A
 * Z`), comma/space separators, implicit repeated commands (a lone `M x y x y` ⇒
 * a `moveto` then a `lineto`), and the single-digit arc flags that may be
 * packed without a separator. Throws on malformed input rather than guessing.
 */
function parsePathData(d: string): PathCommand[] {
  let s = d.trim();
  const commands: PathCommand[] = [];

  const eatSep = (): void => {
    const m = s.match(SEP);
    if (m) {
      s = s.slice(m[0].length);
    }
  };
  const eatNumber = (): number => {
    eatSep();
    const m = s.match(NUMBER);
    if (!m) {
      throw new Error(`Invalid path data: expected a number near "${s.slice(0, 12)}"`);
    }
    s = s.slice(m[0].length);
    return Number.parseFloat(m[0]);
  };
  const eatFlag = (): number => {
    eatSep();
    const m = s.match(FLAG);
    if (!m) {
      throw new Error(`Invalid path data: expected a 0/1 flag near "${s.slice(0, 12)}"`);
    }
    s = s.slice(m[0].length);
    return m[0] === '1' ? 1 : 0;
  };

  let lastKey = '';
  while (s.length > 0) {
    eatSep();
    if (s.length === 0) {
      break;
    }
    const ch = s[0] ?? '';
    let key: string;
    if (/[A-Za-z]/.test(ch)) {
      key = ch;
      s = s.slice(1);
    } else {
      if (!lastKey) {
        throw new Error('Invalid path data: must start with a moveto (M/m) command');
      }
      // Implicit repeat: extra coordinates after an explicit command. A repeated
      // moveto degrades to a lineto, per the SVG path grammar.
      key = lastKey === 'M' ? 'L' : lastKey === 'm' ? 'l' : lastKey;
      if (key === 'Z' || key === 'z') {
        throw new Error('Invalid path data: numbers cannot follow a closepath');
      }
    }

    const lower = key.toLowerCase();
    const count = PARAM_COUNT[lower];
    if (count === undefined) {
      throw new Error(`Invalid path data: unknown command "${key}"`);
    }
    if (lower === 'a') {
      // rx ry x-axis-rotation large-arc-flag sweep-flag x y
      commands.push({
        key,
        data: [
          eatNumber(),
          eatNumber(),
          eatNumber(),
          eatFlag(),
          eatFlag(),
          eatNumber(),
          eatNumber(),
        ],
      });
    } else {
      const data: number[] = [];
      for (let i = 0; i < count; i++) {
        data.push(eatNumber());
      }
      commands.push({ key, data });
    }
    lastKey = key;
  }
  return commands;
}

function dist(a: Point, b: Point): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/**
 * Quantize a flattened sample point to the engine's standard precision. Curve
 * and arc flattening use `Math.cos/sin/sqrt`, which ECMAScript does not require
 * to be correctly rounded; snapping each emitted point to fixed decimals here —
 * before it feeds `doubleLine` and the `d` string — keeps `path` output
 * byte-identical across JS engines (no SSR hydration drift, stable snapshots).
 */
function qPoint(x: number, y: number): Point {
  return [quantize(x), quantize(y)];
}

/** Segment count for a curve, from a control-polygon length estimate. */
function segmentCount(length: number): number {
  return Math.min(Math.max(Math.ceil(length / SEGMENT_LENGTH), 1), MAX_CURVE_SEGMENTS);
}

/** Sample a cubic Bézier, returning points for t in (0, 1] (start excluded). */
function cubicPoints(p0: Point, p1: Point, p2: Point, p3: Point): Point[] {
  const n = segmentCount(dist(p0, p1) + dist(p1, p2) + dist(p2, p3));
  const out: Point[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const e = t * t * t;
    out.push(
      qPoint(
        a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0],
        a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1],
      ),
    );
  }
  return out;
}

/** Sample a quadratic Bézier, returning points for t in (0, 1] (start excluded). */
function quadPoints(p0: Point, p1: Point, p2: Point): Point[] {
  const n = segmentCount(dist(p0, p1) + dist(p1, p2));
  const out: Point[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const a = u * u;
    const b = 2 * u * t;
    const c = t * t;
    out.push(qPoint(a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]));
  }
  return out;
}

/** Signed angle from vector u to vector v. */
function vectorAngle(ux: number, uy: number, vx: number, vy: number): number {
  const dot = ux * vx + uy * vy;
  const len = Math.sqrt((ux * ux + uy * uy) * (vx * vx + vy * vy));
  let a = Math.acos(Math.min(1, Math.max(-1, len === 0 ? 1 : dot / len)));
  if (ux * vy - uy * vx < 0) {
    a = -a;
  }
  return a;
}

/**
 * Flatten an SVG elliptical arc (endpoint parameterization) into sampled points
 * for t in (0, 1] (start excluded), via the center parameterization from SVG
 * spec appendix F.6.5.
 */
function arcPoints(
  p0: Point,
  rxIn: number,
  ryIn: number,
  rotationDeg: number,
  largeArc: number,
  sweep: number,
  end: Point,
): Point[] {
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0 || (p0[0] === end[0] && p0[1] === end[1])) {
    return [qPoint(end[0], end[1])];
  }
  const phi = (rotationDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx = (p0[0] - end[0]) / 2;
  const dy = (p0[1] - end[1]) / 2;
  const x1p = cosPhi * dx + sinPhi * dy;
  const y1p = -sinPhi * dx + cosPhi * dy;

  // Scale up the radii if they are too small to span the endpoints.
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rx *= scale;
    ry *= scale;
  }

  const rxs = rx * rx;
  const rys = ry * ry;
  const num = Math.max(0, rxs * rys - rxs * y1p * y1p - rys * x1p * x1p);
  const den = rxs * y1p * y1p + rys * x1p * x1p;
  let coef = den === 0 ? 0 : Math.sqrt(num / den);
  if (largeArc === sweep) {
    coef = -coef;
  }
  const cxp = (coef * (rx * y1p)) / ry;
  const cyp = (coef * -(ry * x1p)) / rx;

  const cx = cosPhi * cxp - sinPhi * cyp + (p0[0] + end[0]) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (p0[1] + end[1]) / 2;

  const theta1 = vectorAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = vectorAngle(
    (x1p - cxp) / rx,
    (y1p - cyp) / ry,
    (-x1p - cxp) / rx,
    (-y1p - cyp) / ry,
  );
  if (!sweep && dTheta > 0) {
    dTheta -= 2 * Math.PI;
  } else if (sweep && dTheta < 0) {
    dTheta += 2 * Math.PI;
  }

  const n = Math.min(
    Math.max(Math.ceil(Math.abs(dTheta) / ARC_SEGMENT_ANGLE), 2),
    MAX_CURVE_SEGMENTS,
  );
  const out: Point[] = [];
  for (let i = 1; i <= n; i++) {
    const t = theta1 + (dTheta * i) / n;
    const cosT = Math.cos(t);
    const sinT = Math.sin(t);
    out.push(
      qPoint(
        cx + rx * cosT * cosPhi - ry * sinT * sinPhi,
        cy + rx * cosT * sinPhi + ry * sinT * cosPhi,
      ),
    );
  }
  return out;
}

/** Reflect `ctrl` through `cur` (for the smooth S/T shorthand control point). */
function reflect(cur: Point, ctrl: Point | null): Point {
  return ctrl ? [2 * cur[0] - ctrl[0], 2 * cur[1] - ctrl[1]] : [cur[0], cur[1]];
}

/** Convert parsed commands into absolute, flattened polyline subpaths. */
export function linearizePath(d: string): Subpath[] {
  const commands = parsePathData(d);
  const first = commands[0];
  if (first && first.key.toLowerCase() !== 'm') {
    throw new Error('Invalid path data: must start with a moveto (M/m) command');
  }
  const subpaths: Subpath[] = [];
  let current: Subpath | null = null;
  let cur: Point = [0, 0];
  let start: Point = [0, 0];
  let prevCubicCtrl: Point | null = null;
  let prevQuadCtrl: Point | null = null;

  const openSubpath = (at: Point): Subpath => {
    const sp: Subpath = { points: [[at[0], at[1]]], closed: false };
    subpaths.push(sp);
    return sp;
  };
  const ensure = (): Subpath => {
    if (!current) {
      throw new Error('linearizePath: draw command reached with no open subpath');
    }
    return current;
  };

  for (const { key, data } of commands) {
    const lower = key.toLowerCase();
    const rel = key === lower;
    const bx = rel ? cur[0] : 0;
    const by = rel ? cur[1] : 0;
    const pt = (i: number): Point => [bx + (data[i] ?? 0), by + (data[i + 1] ?? 0)];
    // S and T reflect the control point of the command right before them, so
    // anything that isn't a matching curve leaves these null.
    let nextCubic: Point | null = null;
    let nextQuad: Point | null = null;

    // Bind a fresh subpath at the current point before the command moves it,
    // so a draw after `Z` starts at the close point rather than at its own
    // destination.
    if (lower !== 'm' && lower !== 'z' && !current) {
      current = openSubpath(cur);
    }

    switch (lower) {
      case 'm': {
        cur = pt(0);
        start = cur;
        current = openSubpath(cur);
        break;
      }
      case 'l': {
        cur = pt(0);
        ensure().points.push(cur);
        break;
      }
      case 'h': {
        cur = [bx + (data[0] ?? 0), cur[1]];
        ensure().points.push(cur);
        break;
      }
      case 'v': {
        cur = [cur[0], by + (data[0] ?? 0)];
        ensure().points.push(cur);
        break;
      }
      case 'c': {
        const c2 = pt(2);
        const end = pt(4);
        ensure().points.push(...cubicPoints(cur, pt(0), c2, end));
        cur = end;
        nextCubic = c2;
        break;
      }
      case 's': {
        const c2 = pt(0);
        const end = pt(2);
        ensure().points.push(...cubicPoints(cur, reflect(cur, prevCubicCtrl), c2, end));
        cur = end;
        nextCubic = c2;
        break;
      }
      case 'q': {
        const c1 = pt(0);
        const end = pt(2);
        ensure().points.push(...quadPoints(cur, c1, end));
        cur = end;
        nextQuad = c1;
        break;
      }
      case 't': {
        const c1 = reflect(cur, prevQuadCtrl);
        const end = pt(0);
        ensure().points.push(...quadPoints(cur, c1, end));
        cur = end;
        nextQuad = c1;
        break;
      }
      case 'a': {
        const [rx = 0, ry = 0, rotation = 0, largeArc = 0, sweep = 0] = data;
        const end = pt(5);
        ensure().points.push(...arcPoints(cur, rx, ry, rotation, largeArc, sweep, end));
        cur = end;
        break;
      }
      case 'z': {
        if (current) {
          current.closed = true;
        }
        cur = start;
        // A draw command after Z without a new M is valid SVG and starts a new
        // subpath at the close point, so stop appending to the closed one.
        current = null;
        break;
      }
    }
    prevCubicCtrl = nextCubic;
    prevQuadCtrl = nextQuad;
  }
  return subpaths;
}

/** Build the drawable from parsed subpaths. Throws on malformed `d` (via the
 *  strict parser); {@link path} wraps this and degrades instead. */
function buildPath(d: string, o: SketchOptions): SketchDrawable {
  const subpaths = linearizePath(d);
  const rng = mulberry32(o.seed);

  const strokePaths: string[] = [];
  for (const sp of subpaths) {
    if (sp.points.length < 2) {
      continue;
    }
    strokePaths.push(...polylinePaths(sp.points, sp.closed, o, rng));
  }

  // Stroke first, then fill — one shared rng keeps the whole path reproducible
  // as a unit, matching polygon's ordering. Every closed subpath is passed to
  // the filler together as one set of contours, so a compound glyph (a hole —
  // 'O', 'a', '@', a donut) hollows via the even-odd rule instead of filling
  // each contour solid.
  const closedContours = subpaths
    .filter((sp) => sp.closed && sp.points.length >= 3)
    .map((sp) => sp.points);
  const fillPaths = fill(closedContours, o, rng);

  if (isElevated(o)) {
    const srng = shadowRng(o.seed);
    const shadowPaths: string[] = [];
    for (const sp of subpaths) {
      if (sp.points.length < 2) {
        continue;
      }
      shadowPaths.push(...polylinePaths(offsetPoints(sp.points, o.elevation), sp.closed, o, srng));
    }
    return { strokePaths, fillPaths, shadowPaths };
  }
  return { strokePaths, fillPaths };
}

/**
 * Parse an SVG path `d` string and render it as sketchy, jittered path data —
 * the entry point for icons and curved components. Curves (`C/S/Q/T`) and arcs
 * (`A`) are flattened to line segments, then every segment is double-stroked
 * with the same seeded jitter as {@link line}/{@link polygon}, so a path's hand
 * drawn look is identical to the rest of the engine and fully deterministic for
 * a given seed. Closed subpaths (`Z`) fill together with the even-odd rule (so
 * holes stay hollow), and the whole path casts a drop shadow when
 * `o.elevation > 0`.
 *
 * Invalid `d` returns an empty drawable and logs a warning, so one bad icon
 * string can't crash a render or an SSR pass. Use {@link linearizePath} for
 * strict parsing.
 */
export function path(d: string, o: SketchOptions): SketchDrawable {
  try {
    return buildPath(d, o);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    // biome-ignore lint/suspicious/noConsole: path() falls back to an empty drawable, and the warning is the only sign the `d` string was bad.
    console.warn(`@ghds/sketch-core: path() ignoring invalid d string — ${reason}`);
    return { strokePaths: [], fillPaths: [] };
  }
}
