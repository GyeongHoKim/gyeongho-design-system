/**
 * GHD-137: the hand-drawn controls in high contrast mode. This project runs
 * Chromium with `forcedColors: 'active'` (see vitest.config.ts). The controls sit
 * in a `data-theme="dark"` box, so the system colours must also beat a nested theme.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/alert';
import '@ghds/web-components/badge';
import '@ghds/web-components/bubble';
import '@ghds/web-components/button';
import '@ghds/web-components/calendar';
import '@ghds/web-components/card';
import '@ghds/web-components/checkbox';
import '@ghds/web-components/combobox';
import '@ghds/web-components/command';
import '@ghds/web-components/context-menu';
import '@ghds/web-components/input';
import '@ghds/web-components/input-group';
import '@ghds/web-components/input-otp';
import '@ghds/web-components/item';
import '@ghds/web-components/marker';
import '@ghds/web-components/menu';
import '@ghds/web-components/native-select';
import '@ghds/web-components/pagination';
import '@ghds/web-components/progress';
import '@ghds/web-components/radio';
import '@ghds/web-components/select';
import '@ghds/web-components/slider';
import '@ghds/web-components/switch';
import '@ghds/web-components/toggle';
import { userEvent } from '@vitest/browser/context';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  paintsOutsidePalette,
  rendered,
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

beforeEach(() => {
  host = document.createElement('div');
  host.dataset.theme = 'dark';
  document.body.append(host);
});

afterEach(() => host.remove());

const find = (selector: string): HTMLElement[] =>
  rendered(host).filter((element) => element.matches(selector)) as HTMLElement[];

/** Renders and waits for the hand-drawn paths, which need a measured box. */
async function render(markup: string): Promise<HTMLElement> {
  host.innerHTML = markup;
  await vi.waitFor(() => expect(find('path').length).toBeGreaterThan(0));
  return host.firstElementChild as HTMLElement;
}

const row = (role: string, name: string): HTMLElement => {
  const found = find(`[role="${role}"]`).find((element) => element.textContent?.trim() === name);
  if (!found) {
    throw new Error(`no ${role} "${name}"`);
  }
  return found;
};

it('runs in forced colors mode', () => {
  expect(matchMedia('(forced-colors: active)').matches).toBe(true);
});

describe('hand-drawn paints use the system palette', () => {
  it.each([
    '<gh-button>Save</gh-button>',
    '<gh-button variant="danger">Delete</gh-button>',
    '<gh-button variant="neutral">Cancel</gh-button>',
    '<gh-button disabled>Save</gh-button>',
    '<gh-button><a href="#top">Docs</a></gh-button>',
    '<gh-toggle>Bold</gh-toggle>',
    '<gh-toggle pressed>Bold</gh-toggle>',
    '<gh-badge>New</gh-badge>',
    '<gh-badge variant="primary">New</gh-badge>',
    '<gh-badge variant="success">New</gh-badge>',
    '<gh-badge variant="warning">New</gh-badge>',
    '<gh-badge variant="danger">New</gh-badge>',
    '<gh-badge variant="info">New</gh-badge>',
    '<gh-bubble>Hello</gh-bubble>',
    '<gh-bubble variant="sent">Hello</gh-bubble>',
    '<gh-pagination count="5" page="2"></gh-pagination>',
    '<gh-checkbox label="Agree" checked></gh-checkbox>',
    '<gh-checkbox label="Agree" checked disabled></gh-checkbox>',
    '<gh-switch label="Wi-Fi" checked></gh-switch>',
    '<gh-switch label="Wi-Fi"></gh-switch>',
    '<gh-switch label="Wi-Fi" checked disabled></gh-switch>',
    '<gh-radio label="One" value="1" checked></gh-radio>',
    '<gh-slider label="Volume" value="40"></gh-slider>',
    '<gh-progress label="Upload" value="40"></gh-progress>',
    '<gh-input label="Name"></gh-input>',
    '<gh-alert variant="danger">Failed</gh-alert>',
    '<gh-card>Card</gh-card>',
    '<gh-calendar value="2026-01-15"></gh-calendar>',
  ])('%s', async (markup) => {
    await render(markup);
    expect(paintsOutsidePalette(host)).toEqual([]);
    expect(textLostOnBackplate(host)).toEqual([]);
  });
});

describe('the label of a filled control is drawn on the fill', () => {
  it.each([
    ['<gh-button>Save</gh-button>', '.label'],
    ['<gh-button variant="danger">Delete</gh-button>', '.label'],
    ['<gh-button><a href="#top">Docs</a></gh-button>', 'a'],
    ['<gh-toggle pressed>Bold</gh-toggle>', '.label'],
    ['<gh-badge variant="success">New</gh-badge>', '.label'],
    ['<gh-bubble variant="sent">Hello</gh-bubble>', '.content'],
    ['<gh-pagination count="5" page="2"></gh-pagination>', '[aria-current="page"]'],
    ['<gh-calendar value="2026-01-15"></gh-calendar>', '.day.selected'],
  ])('%s', async (markup, selector) => {
    await render(markup);
    const label = find(selector)[0] as HTMLElement;
    expect(getComputedStyle(label).color).toBe(systemColor('HighlightText'));
    expect(getComputedStyle(label).forcedColorAdjust).toBe('none');
    const fills = rendered(host).flatMap((element) => {
      const style = getComputedStyle(element);
      return [style.fill, style.backgroundColor];
    });
    expect(fills).toContain(systemColor('Highlight'));
  });

  it('a disabled gh-button label is grey on the page colour', async () => {
    await render('<gh-button disabled>Save</gh-button>');
    const [label] = find('.label') as [HTMLElement];
    const [fill] = find('.sketch-fill') as [HTMLElement];
    expect(getComputedStyle(label).color).toBe(systemColor('GrayText'));
    expect(getComputedStyle(fill).fill).toBe(systemColor('Canvas'));
  });
});

describe('lists show the highlighted and the selected item', () => {
  const expectSelected = (element: Element) => {
    const style = getComputedStyle(element);
    expect(style.backgroundColor).toBe(systemColor('Highlight'));
    expect(style.color).toBe(systemColor('HighlightText'));
    expect(style.forcedColorAdjust).toBe('none');
  };

  it.each(['gh-select', 'gh-combobox'])('%s', async (tag) => {
    const element = await render(`<${tag} label="Fruit" value="b"></${tag}>`);
    Object.assign(element, { options: ITEMS });
    element.focus();
    await userEvent.keyboard('{ArrowDown}');
    const ringed = () => find('[role="option"]').filter(ringColor);
    const seen = new Set<string>();
    for (const key of ['{ArrowUp}', '{ArrowUp}', '{ArrowDown}', '{ArrowDown}']) {
      await userEvent.keyboard(key);
      await vi.waitFor(() => {
        expect(ringed()).toEqual(find('[role="option"][data-highlighted]'));
        expect(ringed()).toHaveLength(1);
      });
      expectSelected(row('option', 'Banana'));
      const [current] = ringed() as [HTMLElement];
      const name = current.textContent?.trim() ?? '';
      seen.add(name);
      if (name === 'Banana') {
        expect(ringColor(current)).toBe(systemColor('HighlightText'));
      }
    }
    expect([...seen]).toContain('Banana');
    expect(seen.size).toBeGreaterThan(1);
  });

  it('gh-command', async () => {
    host.innerHTML = '<gh-command></gh-command>';
    Object.assign(host.firstElementChild as HTMLElement, { items: ITEMS, open: true });
    await vi.waitFor(() => expect(ringColor(row('option', 'Apple'))).not.toBeNull());
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(ringColor(row('option', 'Banana'))).not.toBeNull());
    expect(ringColor(row('option', 'Apple'))).toBeNull();
  });

  it.each([
    ['<gh-menu label="Actions"></gh-menu>', '.trigger', 'left'],
    ['<gh-context-menu><p id="target">Target</p></gh-context-menu>', '#target', 'right'],
  ] as const)('%s', async (markup, target, button) => {
    host.innerHTML = markup;
    Object.assign(host.firstElementChild as HTMLElement, { items: ITEMS });
    await vi.waitFor(() => expect(find(target)).toHaveLength(1));
    await userEvent.click(find(target)[0] as HTMLElement, { button });
    await vi.waitFor(() => expect(ringColor(row('menuitem', 'Apple'))).not.toBeNull());
    expect(ringColor(row('menuitem', 'Banana'))).toBeNull();

    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(ringColor(row('menuitem', 'Banana'))).not.toBeNull());
    expect(ringColor(row('menuitem', 'Apple'))).toBeNull();
  });
});

describe('a selected gh-item differs from the other rows', () => {
  const rings = (): HTMLElement[] => find('*').filter(ringColor);

  it.each(['default', 'muted', 'outline'])('%s', async (variant) => {
    host.innerHTML = `<gh-item variant="${variant}">Invoices</gh-item>`;
    await vi.waitFor(() => expect(find('.item')).toHaveLength(1));
    expect(rings()).toEqual([]);

    (host.firstElementChild as HTMLElement).toggleAttribute('selected', true);
    await vi.waitFor(() => expect(rings()).toHaveLength(1));
    expect(ringColor(rings()[0] as HTMLElement)).toBe(systemColor('CanvasText'));
  });

  it('the ring stays inside the hand-drawn border', async () => {
    await render('<gh-item variant="outline" selected>Invoices</gh-item>');
    await vi.waitFor(() => expect(rings()).toHaveLength(1));
    const border = getComputedStyle(find('.sketch-stroke')[0] as HTMLElement);
    // The border runs one stroke width in from the edge, and a gap keeps the two lines apart.
    expect(ringInset(rings()[0] as HTMLElement)).toBeGreaterThan(
      2 * Number.parseFloat(border.strokeWidth),
    );
  });

  it('keeps the focus ring of a focusable row', async () => {
    host.innerHTML = '<gh-item selected tabindex="0">Invoices</gh-item>';
    const row = host.firstElementChild as HTMLElement;
    await userEvent.tab();
    expect(document.activeElement).toBe(row);
    expect(getComputedStyle(row).outlineStyle).toBe('auto');
  });
});

describe('a sticky or lined gh-card shows its edge', () => {
  const rings = (): HTMLElement[] => find('*').filter(ringColor);
  const paper = (): HTMLElement => find('.content')[0] as HTMLElement;

  it.each(['sticky', 'lined'])('%s', async (variant) => {
    host.innerHTML = `<gh-card variant="${variant}">Card</gh-card>`;
    await vi.waitFor(() => expect(rings()).toHaveLength(1));
    const edge = rings()[0] as HTMLElement;
    expect(ringColor(edge)).toBe(systemColor('CanvasText'));
    // The edge is drawn inside the paper, along its border.
    expect(ringInset(edge)).toBe(0);
    expect(edge.getBoundingClientRect().toJSON()).toEqual(paper().getBoundingClientRect().toJSON());
  });

  it('a plain card keeps its hand-drawn border alone', async () => {
    await render('<gh-card>Card</gh-card>');
    expect(rings()).toEqual([]);
  });

  it.each([
    ['a focusable card', '<gh-card variant="sticky" tabindex="0">Card</gh-card>'],
    ['a link card', '<gh-card variant="lined" href="#top">Docs</gh-card>'],
  ])('the focus ring of %s sits outside the edge', async (_, markup) => {
    host.innerHTML = markup;
    await vi.waitFor(() => expect(find('.content')).toHaveLength(1));
    await userEvent.tab();
    await vi.waitFor(() => expect(rings()).toHaveLength(2));
    const edge = rings().find((ring) => ring !== paper()) as HTMLElement;
    expect(ringInset(edge)).toBe(0);
    // A gap keeps the focus ring apart from the edge.
    expect(ringInset(paper())).toBeLessThan(
      -Number.parseFloat(getComputedStyle(edge).outlineWidth),
    );
  });
});

it('a focused gh-button shows a ring in the palette', async () => {
  await render('<gh-button>Save</gh-button>');
  await userEvent.tab();
  await vi.waitFor(() =>
    expect(ringColor(find('button')[0] as HTMLElement)).toBe(systemColor('Highlight')),
  );
});

it('gh-marker keeps its words readable and its highlight visible', async () => {
  await render('<p>a <gh-marker>word</gh-marker></p>');
  await vi.waitFor(() => expect(find('.sketch-fill').length).toBeGreaterThan(0));
  const style = getComputedStyle(find('mark')[0] as HTMLElement);
  expect(style.color).toBe(systemColor('CanvasText'));
  expect(style.backgroundColor).toBe(systemColor('Canvas'));
  expect(getComputedStyle(find('.sketch-fill')[0] as Element).stroke).toBe(
    systemColor('Highlight'),
  );
});

describe('an invalid field without a message differs from a valid one', () => {
  const dashes = (): string[] =>
    find('.sketch-stroke').map((path) => getComputedStyle(path).strokeDasharray);

  it.each(['gh-input-group', 'gh-input-otp', 'gh-native-select'])('%s', async (tag) => {
    const field = await render(`<${tag} label="Field">10</${tag}>`);
    await vi.waitFor(() => expect(dashes().length).toBeGreaterThan(0));
    expect(new Set(dashes())).toEqual(new Set(['none']));
    field.toggleAttribute('invalid', true);
    await vi.waitFor(() => {
      expect(dashes().length).toBeGreaterThan(0);
      expect(dashes()).not.toContain('none');
    });
  });

  it('gh-input-otp with round cells', async () => {
    await render(
      '<gh-input-otp length="1" label="Code" invalid style="--comp-inputOtp-size: 24px; --comp-inputOtp-radius: 9999px"></gh-input-otp>',
    );
    // A round cell is all short arcs; skip the paths too short to carry a dash.
    const arcs = (find('.sketch-stroke') as unknown as SVGGeometryElement[]).filter(
      (path) => path.getTotalLength() > Number.parseFloat(getComputedStyle(path).strokeWidth),
    );
    expect(arcs.length).toBeGreaterThan(0);
    expect(arcs.filter((path) => !showsDashes(path))).toEqual([]);
  });
});
