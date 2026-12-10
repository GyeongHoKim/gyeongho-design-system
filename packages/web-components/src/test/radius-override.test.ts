import { rectangle, roundedRectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhAttachment } from '../components/attachment.js';
import { GhBadge } from '../components/badge.js';
import { GhBubble } from '../components/bubble.js';
import { GhCard } from '../components/card.js';
import { GhInputGroup } from '../components/input-group.js';
import { GhInputOtpCell } from '../components/input-otp.js';
import { GhItem } from '../components/item.js';
import { GhNativeSelect } from '../components/native-select.js';
import { GhProgress } from '../components/progress.js';
import { GhSelectListbox } from '../components/select-listbox.js';
import { GhSkeleton } from '../components/skeleton.js';
import type { SketchParams, SketchyBase } from '../sketchy-base.js';
import { cleanup, mount, setSize } from './fixture.js';

// GHD-74/75: consumers theme GHDS by overriding `--sys-*` / `--comp-*` custom
// properties. The rounded background follows such an override live, so the
// hand-drawn outline must trace the surface's *computed* radius, not the
// packaged token. jsdom does not resolve custom properties, so these tests stub
// `getComputedStyle` for the surface that carries the `border-radius`.

const WIDTH = 120;
const HEIGHT = 40;
const SEED = 7;

/** Make `getComputedStyle` report `radius()` for whichever element `isSurface` accepts. */
function stubRadius(isSurface: (el: Element) => boolean, radius: () => string): void {
  const original = globalThis.getComputedStyle.bind(globalThis);
  vi.spyOn(globalThis, 'getComputedStyle').mockImplementation((el, pseudo) => {
    if (isSurface(el)) {
      return { borderTopLeftRadius: radius() } as CSSStyleDeclaration;
    }
    return original(el, pseudo);
  });
}

function params(el: SketchyBase): SketchParams {
  return (el as unknown as { sketchParams(): SketchParams }).sketchParams();
}

function strokes(el: SketchyBase, selector = 'svg.sketch path.sketch-stroke'): (string | null)[] {
  return [...(el.shadowRoot?.querySelectorAll(selector) ?? [])].map((p) => p.getAttribute('d'));
}

/** The element whose `border-radius` paints the background (`null` = the host). */
function surfaceOf(el: SketchyBase, selector: string | null): Element | null {
  return selector ? (el.shadowRoot?.querySelector(selector) ?? null) : el;
}

interface Case {
  name: string;
  create: () => SketchyBase;
  surface: string | null;
}

const cases: Case[] = [
  { name: 'gh-badge', create: () => new GhBadge(), surface: '.badge' },
  { name: 'gh-bubble', create: () => new GhBubble(), surface: '.bubble' },
  {
    name: 'gh-item (outline)',
    create: () => {
      const el = new GhItem();
      el.variant = 'outline';
      return el;
    },
    surface: '.item',
  },
  { name: 'gh-attachment', create: () => new GhAttachment(), surface: '.attachment' },
  { name: 'gh-card (plain)', create: () => new GhCard(), surface: '.content' },
  { name: 'gh-input-otp-cell', create: () => new GhInputOtpCell(), surface: null },
  { name: 'gh-input-group', create: () => new GhInputGroup(), surface: '.group' },
  { name: 'gh-native-select', create: () => new GhNativeSelect(), surface: '.control' },
  { name: 'gh-select-listbox', create: () => new GhSelectListbox(), surface: '.content' },
  { name: 'gh-skeleton (rect)', create: () => new GhSkeleton(), surface: null },
  {
    name: 'gh-skeleton (text)',
    create: () => {
      const el = new GhSkeleton();
      el.variant = 'text';
      return el;
    },
    surface: null,
  },
];

describe('sketch outlines follow an overridden CSS radius (GHD-74/75)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  for (const { name, create, surface } of cases) {
    it(`${name} traces the computed radius, not the packaged token`, async () => {
      let radius = '15px';
      const el = await mount(create());
      el.seed = SEED;
      stubRadius(
        (node) => node === surfaceOf(el, surface),
        () => radius,
      );
      await setSize(el, WIDTH, HEIGHT);
      const options = { ...params(el), seed: SEED };
      expect(strokes(el)).toEqual(roundedRectangle(0, 0, WIDTH, HEIGHT, 15, options).strokePaths);

      // A later theme change on the root (no resize, no property change) redraws.
      radius = '3px';
      document.documentElement.style.setProperty('--sys-radius-md', '3px');
      await Promise.resolve();
      await el.updateComplete;
      expect(strokes(el)).toEqual(roundedRectangle(0, 0, WIDTH, HEIGHT, 3, options).strokePaths);
      document.documentElement.style.removeProperty('--sys-radius-md');
    });
  }

  it('gh-skeleton with `--comp-skeleton-radius: 0px` draws square corners', async () => {
    const el = await mount(new GhSkeleton());
    el.seed = SEED;
    stubRadius(
      (node) => node === el,
      () => '0px',
    );
    await setSize(el, WIDTH, HEIGHT);
    expect(strokes(el)).toEqual(
      rectangle(0, 0, WIDTH, HEIGHT, { ...params(el), seed: SEED }).strokePaths,
    );
  });

  it('gh-badge with `--comp-badge-radius: 0px` draws square corners', async () => {
    const el = await mount(new GhBadge());
    el.seed = SEED;
    stubRadius(
      (node) => node === surfaceOf(el, '.badge'),
      () => '0px',
    );
    await setSize(el, WIDTH, HEIGHT);
    expect(strokes(el)).toEqual(
      rectangle(0, 0, WIDTH, HEIGHT, { ...params(el), seed: SEED }).strokePaths,
    );
  });

  it('gh-badge falls back to its radius token when no computed radius is available', async () => {
    const el = await mount(new GhBadge());
    el.seed = SEED;
    stubRadius(
      (node) => node === surfaceOf(el, '.badge'),
      () => '',
    );
    await setSize(el, WIDTH, HEIGHT);
    expect(strokes(el)).toEqual(
      roundedRectangle(0, 0, WIDTH, HEIGHT, Number.parseFloat(tokens.comp.badge.radius), {
        ...params(el),
        seed: SEED,
      }).strokePaths,
    );
  });

  it('clamps a pill-sized computed radius to half the shorter side', async () => {
    const el = await mount(new GhBubble());
    el.seed = SEED;
    stubRadius(
      (node) => node === surfaceOf(el, '.bubble'),
      () => '9999px',
    );
    await setSize(el, WIDTH, HEIGHT);
    expect(strokes(el)).toEqual(
      roundedRectangle(0, 0, WIDTH, HEIGHT, HEIGHT / 2, { ...params(el), seed: SEED }).strokePaths,
    );
  });

  it('falls back to the radius token when no computed radius is available', async () => {
    const el = await mount(new GhBubble());
    el.seed = SEED;
    stubRadius(
      (node) => node === surfaceOf(el, '.bubble'),
      () => '',
    );
    await setSize(el, WIDTH, HEIGHT);
    expect(strokes(el)).toEqual(
      roundedRectangle(0, 0, WIDTH, HEIGHT, Number.parseFloat(tokens.comp.bubble.radius), {
        ...params(el),
        seed: SEED,
      }).strokePaths,
    );
  });

  it('gh-progress traces the rail and fill with the computed track radius', async () => {
    const inset = Number.parseFloat(tokens.sys.border.width.default);
    const el = await mount(new GhProgress());
    el.value = 50;
    el.seed = SEED;
    stubRadius(
      (node) => node === surfaceOf(el, '.track'),
      () => '0px',
    );
    await setSize(el, 200, 8);
    const options = { ...params(el), seed: SEED };
    const rail = rectangle(inset, inset, 200 - inset * 2, 8 - inset * 2, options);
    const fill = rectangle(inset, inset, 100 - inset * 2, 8 - inset * 2, options);
    expect(strokes(el, 'path.rail-stroke')).toEqual(rail.strokePaths);
    expect(strokes(el, 'path.bar-stroke')).toEqual(fill.strokePaths);
  });
});
