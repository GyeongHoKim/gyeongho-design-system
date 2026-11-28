import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UseSketchParams } from '../sketch/useSketch.js';
import { lightTheme, renderWithTheme } from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { Card } from './Card.js';
import { Combobox } from './Combobox.js';
import { Command } from './Command.js';
import { ContextMenu } from './ContextMenu.js';
import { DatePicker } from './DatePicker.js';
import { HoverCard } from './HoverCard.js';
import { Input } from './Input.js';
import { Item, ItemContent, ItemTitle } from './Item.js';
import { Kbd } from './Kbd.js';
import { NavigationMenu } from './NavigationMenu.js';
import { Popover } from './Popover.js';
import { Progress } from './Progress.js';
import { Select, type SelectOption } from './Select.js';
import { Skeleton } from './Skeleton.js';
import { Textarea } from './Textarea.js';

// GHD-74: a component whose background Box is rounded by a radius token must
// pass the same radius to useSketch, so the hand-drawn outline (and its
// elevation shadow) follows the corners instead of squaring them off.
//
// jsdom never fires `onLayout`, so no path is drawn; record what each component
// asks useSketch for instead.
const calls = vi.hoisted(() => [] as UseSketchParams[]);
vi.mock('../sketch/useSketch.js', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../sketch/useSketch.js')>();
  return {
    ...mod,
    useSketch: (params: UseSketchParams) => {
      calls.push(params);
      return mod.useSketch(params);
    },
  };
});

const OPTIONS: SelectOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
];

const r = lightTheme.borderRadii;

interface Case {
  name: string;
  ui: ReactElement;
  /** Radii of the component's own useSketch calls, in hook order. */
  radii: number[];
}

const cases: Case[] = [
  {
    name: 'Item',
    ui: (
      <Item variant="outline" selected>
        <ItemContent>
          <ItemTitle>Row</ItemTitle>
        </ItemContent>
      </Item>
    ),
    radii: [r.item],
  },
  { name: 'Kbd', ui: <Kbd>Ctrl</Kbd>, radii: [r.sm] },
  { name: 'Input', ui: <Input placeholder="Email" />, radii: [r.sm] },
  { name: 'Textarea', ui: <Textarea label="Bio" />, radii: [r.sm] },
  {
    name: 'Select (trigger, panel)',
    ui: <Select label="Fruit" options={OPTIONS} />,
    radii: [r.sm, r.md],
  },
  {
    name: 'Card (plain)',
    ui: (
      <Card>
        <Text>Body</Text>
      </Card>
    ),
    radii: [r.card],
  },
  {
    name: 'Combobox (trigger, panel)',
    ui: <Combobox label="Fruit" options={OPTIONS} />,
    radii: [r.md, r.md],
  },
  {
    name: 'ContextMenu',
    ui: (
      <ContextMenu
        triggerLabel="Row"
        trigger={<Text>Row</Text>}
        items={[{ value: 'copy', label: 'Copy' }]}
      />
    ),
    radii: [r.md],
  },
  {
    name: 'HoverCard',
    ui: (
      <HoverCard triggerLabel="@ghost" trigger={<Text>@ghost</Text>}>
        <Text>Preview</Text>
      </HoverCard>
    ),
    radii: [r.md],
  },
  {
    name: 'Popover',
    ui: (
      <Popover triggerLabel="More" trigger={<Text>More</Text>}>
        <Text>Panel</Text>
      </Popover>
    ),
    radii: [r.md],
  },
  {
    name: 'NavigationMenu',
    ui: (
      <NavigationMenu
        items={[{ value: 'products', label: 'Products', links: [{ value: 'crm', label: 'CRM' }] }]}
      />
    ),
    radii: [r.md],
  },
  { name: 'DatePicker', ui: <DatePicker label="Due" />, radii: [r.md] },
  {
    name: 'Command',
    ui: <Command open onClose={() => {}} items={[{ value: 'new', label: 'New file' }]} />,
    radii: [r.lg],
  },
  // GHD-75: the rail and fill clip to a pill (half the track height).
  {
    name: 'Progress (rail, fill)',
    ui: <Progress value={50} label="Upload" />,
    radii: [lightTheme.progressTrackHeight / 2, lightTheme.progressTrackHeight / 2],
  },
  { name: 'Skeleton (rect)', ui: <Skeleton variant="rect" />, radii: [lightTheme.skeletonRadius] },
  { name: 'Skeleton (text)', ui: <Skeleton variant="text" />, radii: [r.pill] },
];

describe('rounded sketch outlines (GHD-74, GHD-75)', () => {
  beforeEach(() => {
    calls.length = 0;
  });

  for (const { name, ui, radii } of cases) {
    it(`${name} passes its background radius token to useSketch`, () => {
      renderWithTheme(ui);
      // A parent's hooks run before its children render, so the component's own
      // useSketch calls come first.
      expect(calls.slice(0, radii.length).map((c) => c.radius)).toEqual(radii);
    });
  }

  // Only the outline variant renders a sketch, so the others must not pay for
  // generating (rounded) geometry on every layout.
  it.each(['default', 'muted'] as const)('Item (%s) disables sketch generation', (variant) => {
    renderWithTheme(
      <Item variant={variant} selected>
        <ItemContent>
          <ItemTitle>Row</ItemTitle>
        </ItemContent>
      </Item>,
    );
    expect(calls[0]?.enabled).toBe(false);
  });

  it('Item (outline) keeps sketch generation enabled', () => {
    renderWithTheme(
      <Item variant="outline">
        <ItemContent>
          <ItemTitle>Row</ItemTitle>
        </ItemContent>
      </Item>,
    );
    expect(calls[0]?.enabled).not.toBe(false);
  });
});
