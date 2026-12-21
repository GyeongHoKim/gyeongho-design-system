// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  type Affine,
  type ClientBox,
  measureLineBoxes,
  sameLineBoxes,
  toLocalBox,
  wrappingAncestor,
} from './line-boxes.js';

/** Local → client matrix: rotate by `deg`, scale by `s`, then translate. */
function similarity(deg: number, s: number, e: number, f: number): Affine {
  const r = (deg * Math.PI) / 180;
  return {
    a: s * Math.cos(r),
    b: s * Math.sin(r),
    c: -s * Math.sin(r),
    d: s * Math.cos(r),
    e,
    f,
  };
}

/** The client bounding box of local rect `(x, y, w, h)` after `m`. */
function clientBox(x: number, y: number, w: number, h: number, m: Affine) {
  const pts = [
    [x, y],
    [x + w, y],
    [x, y + h],
    [x + w, y + h],
  ].map(([px = 0, py = 0]) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f]);
  const xs = pts.map(([px = 0]) => px);
  const ys = pts.map(([, py = 0]) => py);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

/** jsdom has no layout, so `host` reports these boxes as its line fragments. */
function giveLines(host: Element, lines: readonly ClientBox[]): void {
  host.getClientRects = () =>
    Object.assign(
      lines.map((l) => ({ ...l, x: l.left, y: l.top, right: 0, bottom: 0, toJSON: () => ({}) })),
      { item: () => null },
    ) as unknown as DOMRectList;
}

function expectBox(
  actual: ReturnType<typeof toLocalBox>,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  expect(actual.x).toBeCloseTo(x, 6);
  expect(actual.y).toBeCloseTo(y, 6);
  expect(actual.width).toBeCloseTo(w, 6);
  expect(actual.height).toBeCloseTo(h, 6);
}

describe('toLocalBox (GHD-85)', () => {
  it('is a plain translation for an untransformed surface', () => {
    const m = similarity(0, 1, 40, 10);
    expectBox(toLocalBox({ left: 50, top: 15, width: 100, height: 24 }, m), 10, 5, 100, 24);
  });

  it('undoes a scale, so a scale(0.5) line box keeps its full local width', () => {
    const m = similarity(0, 0.5, 40, 10);
    expectBox(toLocalBox(clientBox(-20, 30, 180, 24, m), m), -20, 30, 180, 24);
  });

  it.each([-179, 180, 30, -60, 90])('recovers the local box exactly under rotate(%ddeg)', (deg) => {
    const m = similarity(deg, 1.25, 300, 200);
    expectBox(toLocalBox(clientBox(-100, 30, 90, 24, m), m), -100, 30, 90, 24);
  });

  it('falls back to a covering box at 45°, where the bounding box is ambiguous', () => {
    const m = similarity(45, 1, 0, 0);
    const local = toLocalBox(clientBox(0, 0, 100, 20, m), m);
    expect(local.x).toBeLessThanOrEqual(0);
    expect(local.y).toBeLessThanOrEqual(0);
    expect(local.x + local.width).toBeGreaterThanOrEqual(100 - 1e-6);
    expect(local.y + local.height).toBeGreaterThanOrEqual(20 - 1e-6);
  });

  it('collapses for a degenerate (zero-scale) surface instead of dividing by zero', () => {
    const m = similarity(0, 0, 0, 0);
    expect(toLocalBox({ left: 0, top: 0, width: 10, height: 10 }, m)).toEqual({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    });
  });
});

describe('measureLineBoxes (GHD-85)', () => {
  it('maps every line box through the surface screen CTM when available', () => {
    const host = document.createElement('mark');
    const m = similarity(0, 0.5, 40, 10);
    giveLines(host, [clientBox(0, 0, 180, 24, m), clientBox(-100, 30, 90, 24, m)]);
    const surface = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    surface.getScreenCTM = () => m as DOMMatrix;
    expect(measureLineBoxes(host, surface)).toEqual([
      { x: 0, y: 0, width: 180, height: 24 },
      { x: -100, y: 30, width: 90, height: 24 },
    ]);
  });

  it('subtracts the surface position and rounds when there is no screen CTM', () => {
    const host = document.createElement('mark');
    giveLines(host, [
      { left: 50.4, top: 15.6, width: 99.6, height: 24 },
      { left: 40, top: 0, width: 0, height: 24 },
    ]);
    const surface = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    Object.defineProperty(surface, 'getScreenCTM', { value: undefined });
    surface.getBoundingClientRect = () => ({ left: 40, top: 10 }) as DOMRect;
    expect(measureLineBoxes(host, surface)).toEqual([{ x: 10, y: 6, width: 100, height: 24 }]);
  });

  it('falls back to the bounding box when the host reports no line fragments', () => {
    const host = document.createElement('mark');
    giveLines(host, []);
    host.getBoundingClientRect = () => ({ left: 5, top: 5, width: 60, height: 20 }) as DOMRect;
    expect(measureLineBoxes(host, null)).toEqual([{ x: 0, y: 0, width: 60, height: 20 }]);
  });
});

describe('sameLineBoxes', () => {
  const line = { x: 0, y: 0, width: 100, height: 24 };

  it('is true for equal lists', () => {
    expect(sameLineBoxes([line], [{ ...line }])).toBe(true);
  });

  it.each([
    ['x', { ...line, x: 1 }],
    ['y', { ...line, y: 1 }],
    ['width', { ...line, width: 99 }],
    ['height', { ...line, height: 23 }],
  ])('is false when one %s differs', (_, other) => {
    expect(sameLineBoxes([line], [other])).toBe(false);
  });

  it('is false when a line is added', () => {
    expect(sameLineBoxes([line], [line, line])).toBe(false);
  });
});

describe('wrappingAncestor (GHD-85)', () => {
  it('skips inline and display: contents ancestors', () => {
    const block = document.createElement('p');
    block.style.display = 'block';
    const em = document.createElement('em');
    em.style.display = 'inline';
    const contents = document.createElement('span');
    contents.style.display = 'contents';
    const mark = document.createElement('mark');
    block.append(em);
    em.append(contents);
    contents.append(mark);
    document.body.append(block);
    expect(wrappingAncestor(mark)).toBe(block);
    block.remove();
  });
});
