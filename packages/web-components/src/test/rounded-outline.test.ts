import { roundedRectangle } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { afterEach, describe, expect, it } from 'vitest';
import { GhAttachment } from '../components/attachment.js';
import { GhBubble } from '../components/bubble.js';
import { GhCard } from '../components/card.js';
import { GhInputGroup } from '../components/input-group.js';
import { GhInputOtpCell } from '../components/input-otp.js';
import { GhItem } from '../components/item.js';
import { GhNativeSelect } from '../components/native-select.js';
import { GhSelectListbox } from '../components/select-listbox.js';
import type { SketchParams, SketchyBase } from '../sketchy-base.js';
import { cleanup, mount, setSize } from './fixture.js';

// GHD-74: components whose background is rounded by a radius token must trace
// their hand-drawn outline with the same radius, not a square rectangle.

const WIDTH = 120;
const HEIGHT = 40;
const SEED = 7;

interface Case {
  name: string;
  create: () => SketchyBase;
  radius: string;
}

const cases: Case[] = [
  { name: 'gh-bubble', create: () => new GhBubble(), radius: tokens.comp.bubble.radius },
  {
    name: 'gh-item (outline)',
    create: () => {
      const el = new GhItem();
      el.variant = 'outline';
      el.selected = true;
      return el;
    },
    radius: tokens.comp.item.radius,
  },
  {
    name: 'gh-attachment',
    create: () => new GhAttachment(),
    radius: tokens.comp.attachment.radius,
  },
  // The plain card's background is `comp.card.radius` (shared with React and RN Card).
  { name: 'gh-card (plain)', create: () => new GhCard(), radius: tokens.comp.card.radius },
  {
    name: 'gh-input-otp-cell',
    create: () => new GhInputOtpCell(),
    radius: tokens.comp.inputOtp.radius,
  },
  {
    name: 'gh-input-group',
    create: () => new GhInputGroup(),
    radius: tokens.comp.inputGroup.radius,
  },
  {
    name: 'gh-native-select',
    create: () => new GhNativeSelect(),
    radius: tokens.comp.nativeSelect.radius,
  },
  {
    name: 'gh-select-listbox',
    create: () => new GhSelectListbox(),
    radius: tokens.comp.select.panel.radius,
  },
];

describe('rounded sketch outlines (GHD-74)', () => {
  afterEach(cleanup);

  for (const { name, create, radius } of cases) {
    it(`${name} traces its outline with its radius token`, async () => {
      const el = await mount(create());
      el.seed = SEED;
      await setSize(el, WIDTH, HEIGHT);
      const params = (el as unknown as { sketchParams(): SketchParams }).sketchParams();
      const expected = roundedRectangle(0, 0, WIDTH, HEIGHT, Number.parseFloat(radius), {
        ...params,
        seed: SEED,
      });
      const ds = [...(el.shadowRoot?.querySelectorAll('svg.sketch path.sketch-stroke') ?? [])].map(
        (p) => p.getAttribute('d'),
      );
      expect(ds).toEqual(expected.strokePaths);
    });
  }
});
