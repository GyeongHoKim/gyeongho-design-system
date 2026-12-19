/**
 * GHD-137: the hand-drawn controls in high contrast mode. This project runs
 * Chromium with `forcedColors: 'active'` (see vitest.config.ts). The controls sit
 * in a `data-theme="dark"` box, so the system colours must also beat a nested theme.
 */
import '@ghds/tokens/css';
import { Alert } from '@ghds/react/alert';
import { Badge } from '@ghds/react/badge';
import { Bubble } from '@ghds/react/bubble';
import { Button } from '@ghds/react/button';
import { Calendar } from '@ghds/react/calendar';
import { Card } from '@ghds/react/card';
import { Chart } from '@ghds/react/chart';
import { Checkbox } from '@ghds/react/checkbox';
import { Combobox } from '@ghds/react/combobox';
import { Command } from '@ghds/react/command';
import { ContextMenu } from '@ghds/react/context-menu';
import { Input } from '@ghds/react/input';
import { InputGroup, InputGroupInput } from '@ghds/react/input-group';
import { InputOTP } from '@ghds/react/input-otp';
import { Item } from '@ghds/react/item';
import { Marker } from '@ghds/react/marker';
import { Menu } from '@ghds/react/menu';
import { Menubar } from '@ghds/react/menubar';
import { Pagination } from '@ghds/react/pagination';
import { Progress } from '@ghds/react/progress';
import { Radio } from '@ghds/react/radio';
import { Select, SelectOption } from '@ghds/react/select';
import { Slider } from '@ghds/react/slider';
import { Switch } from '@ghds/react/switch';
import { Toggle } from '@ghds/react/toggle';
import { userEvent } from '@vitest/browser/context';
import type { ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  paintsOutsidePalette,
  ringColor,
  ringInset,
  showsDashes,
  systemColor,
  textLostOnBackplate,
} from './forcedColors';

const ITEMS = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana' },
  { value: 'c', label: 'Cherry' },
];

let host: HTMLElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  host.dataset.theme = 'dark';
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  host.remove();
});

/** Renders and waits for the hand-drawn paths, which need a measured box. */
async function render(node: ReactNode, sketched = true): Promise<void> {
  root.render(node);
  await vi.waitFor(() => expect(host.querySelector(sketched ? 'svg path' : '*')).not.toBeNull());
}

const byRole = (role: string, name: string): HTMLElement => {
  const found = [...document.querySelectorAll<HTMLElement>(`[role="${role}"]`)].find(
    (element) => element.textContent?.trim() === name,
  );
  if (!found) {
    throw new Error(`no ${role} "${name}"`);
  }
  return found;
};

it('runs in forced colors mode', () => {
  expect(matchMedia('(forced-colors: active)').matches).toBe(true);
});

describe('hand-drawn paints use the system palette', () => {
  const cases: Record<string, ReactNode> = {
    'Button primary': <Button>Save</Button>,
    'Button danger': <Button variant="danger">Delete</Button>,
    'Button neutral': <Button variant="neutral">Cancel</Button>,
    'Button disabled': <Button disabled>Save</Button>,
    'Toggle off': <Toggle>Bold</Toggle>,
    'Toggle pressed': <Toggle defaultPressed>Bold</Toggle>,
    'Badge neutral': <Badge>New</Badge>,
    'Badge primary': <Badge variant="primary">New</Badge>,
    'Badge success': <Badge variant="success">New</Badge>,
    'Badge warning': <Badge variant="warning">New</Badge>,
    'Badge danger': <Badge variant="danger">New</Badge>,
    'Badge info': <Badge variant="info">New</Badge>,
    'Bubble received': <Bubble>Hello</Bubble>,
    'Bubble sent': <Bubble variant="sent">Hello</Bubble>,
    Pagination: <Pagination count={5} page={2} />,
    'Checkbox checked': <Checkbox label="Agree" defaultChecked />,
    'Checkbox disabled': <Checkbox label="Agree" defaultChecked disabled />,
    'Switch on': <Switch label="Wi-Fi" defaultChecked />,
    'Switch off': <Switch label="Wi-Fi" />,
    'Switch disabled': <Switch label="Wi-Fi" defaultChecked disabled />,
    Radio: <Radio label="One" name="r" value="1" defaultChecked />,
    Slider: <Slider label="Volume" defaultValue={40} />,
    Progress: <Progress label="Upload" value={40} />,
    Input: <Input label="Name" />,
    Alert: <Alert variant="danger">Failed</Alert>,
    Card: <Card>Card</Card>,
  };

  it.each(Object.entries(cases))('%s', async (_name, node) => {
    await render(node);
    expect(paintsOutsidePalette(host)).toEqual([]);
    expect(textLostOnBackplate(host)).toEqual([]);
  });
});

describe('the label of a filled control is drawn on the fill', () => {
  const cases: Record<string, ReactNode> = {
    'Button primary': <Button>Save</Button>,
    'Button danger': <Button variant="danger">Delete</Button>,
    'Button as a link': (
      <Button asChild>
        <a href="#top">Docs</a>
      </Button>
    ),
    Toggle: <Toggle defaultPressed>Bold</Toggle>,
    Badge: <Badge variant="success">New</Badge>,
    Bubble: <Bubble variant="sent">Hello</Bubble>,
  };

  it.each(Object.entries(cases))('%s', async (_name, node) => {
    await render(node);
    const fill = [...host.querySelectorAll('svg path')].map((path) => getComputedStyle(path).fill);
    expect(fill).toContain(systemColor('Highlight'));
    const label = [...host.querySelectorAll('span, a, button, div')].pop() as HTMLElement;
    expect(getComputedStyle(label).color).toBe(systemColor('HighlightText'));
    expect(getComputedStyle(label).forcedColorAdjust).toBe('none');
  });

  it('a disabled Button label is grey on the page colour', async () => {
    await render(<Button disabled>Save</Button>);
    const fills = [...host.querySelectorAll('svg path')].map((path) => getComputedStyle(path).fill);
    expect(fills).toContain(systemColor('Canvas'));
    expect(getComputedStyle(host.querySelector('button') as Element).color).toBe(
      systemColor('GrayText'),
    );
  });

  it('the current page', async () => {
    await render(<Pagination count={5} page={2} />);
    const current = host.querySelector('[aria-current="page"]') as HTMLElement;
    expect(getComputedStyle(current).color).toBe(systemColor('HighlightText'));
    expect(getComputedStyle(current).forcedColorAdjust).toBe('none');
  });

  it('the selected Calendar day', async () => {
    await render(<Calendar value={new Date(2026, 0, 15)} aria-label="Date" />, false);
    const day = host.querySelector('[aria-pressed="true"]') as HTMLElement;
    const style = getComputedStyle(day);
    expect(style.backgroundColor).toBe(systemColor('Highlight'));
    expect(style.color).toBe(systemColor('HighlightText'));
    expect(style.forcedColorAdjust).toBe('none');
  });
});

describe('lists show the highlighted and the selected item', () => {
  const expectSelected = (element: Element) => {
    expect(getComputedStyle(element).backgroundColor).toBe(systemColor('Highlight'));
    expect(getComputedStyle(element).color).toBe(systemColor('HighlightText'));
    expect(getComputedStyle(element).forcedColorAdjust).toBe('none');
  };

  it('Select', async () => {
    await render(
      <Select label="Fruit" defaultValue="b">
        {ITEMS.map((item) => (
          <SelectOption key={item.value} value={item.value}>
            {item.label}
          </SelectOption>
        ))}
      </Select>,
    );
    (host.querySelector('button') as HTMLElement).focus();
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expectSelected(byRole('option', 'Banana')));
    expect(ringColor(byRole('option', 'Banana'))).toBe(systemColor('HighlightText'));
    expect(ringColor(byRole('option', 'Cherry'))).toBeNull();

    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(ringColor(byRole('option', 'Cherry'))).not.toBeNull());
    expectSelected(byRole('option', 'Banana'));
    expect(ringColor(byRole('option', 'Banana'))).toBeNull();
  });

  it('Combobox', async () => {
    await render(<Combobox label="Fruit" options={ITEMS} defaultValue="b" />);
    (host.querySelector('input') as HTMLElement).focus();
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expectSelected(byRole('option', 'Banana')));
    const input = host.querySelector('input') as HTMLElement;
    const ringed = () => ITEMS.map((i) => byRole('option', i.label)).filter(ringColor);
    const steps = ['{ArrowUp}', '{ArrowUp}', '{ArrowDown}', '{ArrowDown}'];
    const seen = new Set<string>();
    for (const key of steps) {
      await userEvent.keyboard(key);
      await vi.waitFor(() =>
        expect(ringed().map((row) => row.id)).toEqual([
          input.getAttribute('aria-activedescendant'),
        ]),
      );
      const [row] = ringed() as [HTMLElement];
      seen.add(row.textContent ?? '');
      if (row.textContent === 'Banana') {
        expect(ringColor(row)).toBe(systemColor('HighlightText'));
      }
    }
    expect([...seen]).toContain('Banana');
    expect(seen.size).toBeGreaterThan(1);
  });

  it('Command', async () => {
    await render(
      <Command aria-label="Commands" groups={[{ heading: 'Fruit', items: ITEMS }]} />,
      false,
    );
    (host.querySelector('input') as HTMLElement).focus();
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(ringColor(byRole('option', 'Banana'))).not.toBeNull());
    expect(ringColor(byRole('option', 'Apple'))).toBeNull();
  });

  const menus: Record<string, { node: ReactNode; open: () => Promise<void> }> = {
    Menu: {
      node: <Menu label="Actions" items={ITEMS} />,
      open: () => userEvent.click(host.querySelector('button') as Element),
    },
    Menubar: {
      node: <Menubar aria-label="App" menus={[{ label: 'File', items: ITEMS }]} />,
      open: () => userEvent.click(host.querySelector('button') as Element),
    },
    ContextMenu: {
      node: (
        <ContextMenu items={ITEMS}>
          <div id="target">Target</div>
        </ContextMenu>
      ),
      open: () => userEvent.click(host.querySelector('#target') as Element, { button: 'right' }),
    },
  };

  it.each(Object.entries(menus))('%s', async (_name, { node, open }) => {
    await render(node, false);
    await open();
    await vi.waitFor(() => expect(ringColor(byRole('menuitem', 'Apple'))).not.toBeNull());
    expect(ringColor(byRole('menuitem', 'Banana'))).toBeNull();

    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(ringColor(byRole('menuitem', 'Banana'))).not.toBeNull());
    expect(ringColor(byRole('menuitem', 'Apple'))).toBeNull();
  });
});

describe('a selected Item differs from the other rows', () => {
  const rings = (): Element[] => [...host.querySelectorAll('*')].filter(ringColor);

  it.each(['default', 'muted', 'outline'] as const)('%s', async (variant) => {
    await render(<Item variant={variant}>Invoices</Item>, variant === 'outline');
    expect(rings()).toEqual([]);

    root.render(
      <Item variant={variant} selected>
        Invoices
      </Item>,
    );
    await vi.waitFor(() => expect(rings()).toHaveLength(1));
    expect(ringColor(rings()[0] as Element)).toBe(systemColor('CanvasText'));
  });

  it('the ring stays inside the hand-drawn border', async () => {
    await render(
      <Item variant="outline" selected>
        Invoices
      </Item>,
    );
    await vi.waitFor(() => expect(rings()).toHaveLength(1));
    const border = getComputedStyle(host.querySelector('svg path') as Element);
    // The border runs one stroke width in from the edge, and a gap keeps the two lines apart.
    expect(ringInset(rings()[0] as Element)).toBeGreaterThan(
      2 * Number.parseFloat(border.strokeWidth),
    );
  });

  it('keeps the focus ring of a focusable row', async () => {
    await render(
      <Item selected tabIndex={0}>
        Invoices
      </Item>,
      false,
    );
    await userEvent.tab();
    const row = host.firstElementChild as HTMLElement;
    expect(document.activeElement).toBe(row);
    expect(getComputedStyle(row).outlineStyle).toBe('auto');
  });
});

describe('a sticky or lined Card shows its edge', () => {
  const rings = (): Element[] => [...host.querySelectorAll('*')].filter(ringColor);
  const paper = (): HTMLElement => host.firstElementChild as HTMLElement;

  it.each(['sticky', 'lined'] as const)('%s', async (variant) => {
    await render(<Card variant={variant}>Card</Card>, false);
    await vi.waitFor(() => expect(rings()).toHaveLength(1));
    const edge = rings()[0] as Element;
    expect(ringColor(edge)).toBe(systemColor('CanvasText'));
    // The edge is drawn inside the paper, along its border.
    expect(ringInset(edge)).toBe(0);
    expect(edge.getBoundingClientRect().toJSON()).toEqual(paper().getBoundingClientRect().toJSON());
  });

  it('a plain card keeps its hand-drawn border alone', async () => {
    await render(<Card>Card</Card>);
    expect(rings()).toEqual([]);
  });

  it.each([
    [
      'a focusable card',
      <Card key="tab" variant="sticky" tabIndex={0}>
        Card
      </Card>,
    ],
    [
      'a link card',
      <Card key="link" variant="lined" asChild>
        <a href="#top">Docs</a>
      </Card>,
    ],
  ])('the focus ring of %s sits outside the edge', async (_, card) => {
    await render(card, false);
    await userEvent.tab();
    expect(document.activeElement).toBe(paper());
    await vi.waitFor(() => expect(rings()).toHaveLength(2));
    const edge = rings().find((ring) => ring !== paper()) as Element;
    expect(ringInset(edge)).toBe(0);
    // A gap keeps the focus ring apart from the edge.
    expect(ringInset(paper())).toBeLessThan(
      -Number.parseFloat(getComputedStyle(edge).outlineWidth),
    );
  });
});

it('a focused Button shows a ring in the palette', async () => {
  await render(<Button>Save</Button>);
  await userEvent.tab();
  const button = host.querySelector('button') as HTMLElement;
  await vi.waitFor(() => expect(ringColor(button)).toBe(systemColor('Highlight')));
});

it('Marker keeps its words readable and its highlight visible', async () => {
  await render(
    <p>
      a <Marker>word</Marker>
    </p>,
  );
  const word = [...host.querySelectorAll('mark *')].find((e) => e.textContent === 'word');
  const style = getComputedStyle(word as Element);
  expect(style.color).toBe(systemColor('CanvasText'));
  expect(style.backgroundColor).toBe(systemColor('Canvas'));
  const line = host.querySelector('svg path') as Element;
  expect(getComputedStyle(line).stroke).toBe(systemColor('Highlight'));
});

it('the Chart legend keeps the series colours', async () => {
  await render(
    <Chart
      type="bar"
      aria-label="Sales"
      categories={['Q1', 'Q2']}
      series={[
        { name: 'A', data: [1, 2] },
        { name: 'B', data: [2, 1] },
      ]}
    />,
  );
  const swatches = [...host.querySelectorAll('li [aria-hidden="true"]')].map(
    (swatch) => getComputedStyle(swatch).backgroundColor,
  );
  const fills = [...host.querySelectorAll('svg path')].map((path) => getComputedStyle(path).fill);
  expect(new Set(swatches).size).toBe(2);
  for (const swatch of swatches) {
    expect(fills).toContain(swatch);
  }
});

describe('an invalid field without a message differs from a valid one', () => {
  const group = (invalid: boolean): ReactNode => (
    <InputGroup invalid={invalid}>
      <InputGroupInput aria-label="Amount" />
    </InputGroup>
  );
  const otp = (invalid: boolean): ReactNode => (
    <InputOTP length={1} invalid={invalid} aria-label="Code" />
  );
  const outline = (): SVGGeometryElement[] =>
    [...host.querySelectorAll<SVGGeometryElement>('svg path')].filter(
      (path) => getComputedStyle(path).stroke !== 'none',
    );
  const dashes = (): string[] => outline().map((path) => getComputedStyle(path).strokeDasharray);

  it.each([
    ['InputGroup', group],
    ['InputOTP', otp],
  ] as const)('%s', async (_name, field) => {
    await render(field(false));
    expect(new Set(dashes())).toEqual(new Set(['none']));
    root.render(field(true));
    await vi.waitFor(() => {
      expect(dashes().length).toBeGreaterThan(0);
      expect(dashes()).not.toContain('none');
    });
    // Skip the paths too short to carry a dash.
    const parts = outline().filter(
      (path) => path.getTotalLength() > Number.parseFloat(getComputedStyle(path).strokeWidth),
    );
    expect(parts.length).toBeGreaterThan(0);
    expect(parts.filter((path) => !showsDashes(path))).toEqual([]);
  });
});
