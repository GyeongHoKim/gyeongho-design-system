import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');

type Tier = 'ref' | 'sys' | 'comp';

interface TokenEntry {
  value: unknown;
  type: string | undefined;
}

type TokenMap = Map<string, TokenEntry>;

const REFERENCE = /\{([^}]+)\}/g;
const WHOLE_REFERENCE = /^\{([^}]+)\}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function flatten(
  node: unknown,
  prefix: string,
  inherited: string | undefined,
  out: TokenMap,
): void {
  if (!isRecord(node)) {
    return;
  }
  if ('$value' in node) {
    const type = typeof node.$type === 'string' ? node.$type : inherited;
    out.set(prefix, { value: node.$value, type });
    return;
  }
  const nextType = typeof node.$type === 'string' ? node.$type : inherited;
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$')) {
      continue;
    }
    flatten(child, prefix ? `${prefix}.${key}` : key, nextType, out);
  }
}

function loadFiles(files: string[]): TokenMap {
  const map: TokenMap = new Map();
  for (const file of files) {
    const json = JSON.parse(readFileSync(file, 'utf8'));
    flatten(json, '', undefined, map);
  }
  return map;
}

function jsonFilesIn(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => path.join(dir, name));
}

const REF_FILES = jsonFilesIn(path.join(SRC, 'ref'));
const COMP_FILES = jsonFilesIn(path.join(SRC, 'comp'));
const SHARED_FILE = path.join(SRC, 'sys', '_shared.json');
const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];

function themeFile(theme: Theme): string {
  return path.join(SRC, 'sys', `${theme}.json`);
}

function themeMap(theme: Theme): TokenMap {
  return loadFiles([...REF_FILES, SHARED_FILE, themeFile(theme), ...COMP_FILES]);
}

function tierOf(tokenPath: string): Tier {
  return tokenPath.split('.')[0] as Tier;
}

function referencesIn(value: unknown): string[] {
  if (typeof value !== 'string') {
    return [];
  }
  return [...value.matchAll(REFERENCE)].map((match) => match[1] as string);
}

function resolve(tokenPath: string, map: TokenMap, seen = new Set<string>()): string {
  if (seen.has(tokenPath)) {
    throw new Error(`circular reference at ${tokenPath}`);
  }
  seen.add(tokenPath);
  const entry = map.get(tokenPath);
  if (!entry) {
    throw new Error(`missing token ${tokenPath}`);
  }
  if (typeof entry.value === 'string') {
    const whole = WHOLE_REFERENCE.exec(entry.value);
    if (whole) {
      return resolve(whole[1] as string, map, seen);
    }
  }
  return String(entry.value);
}

// --- WCAG relative luminance / contrast ---
function channel(srgb: number): number {
  const c = srgb / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function rgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

// --- Contrast matrix (generated, not a hardcoded subset) ---
//
// Thresholds per WCAG 2.1: 4.5:1 for normal body text (1.4.3); 3:1 for large
// text and informational non-text UI such as icons and state-bearing borders
// (1.4.11). Every text/icon/border role is checked against EVERY neutral
// background surface, so a regression in any pairing fails the build.
//
// EXEMPT (WCAG 1.4.3): `disabled` text/background and purely decorative borders
// (`border.default`/`strong`/`subtle`) carry no contrast requirement and are
// intentionally excluded from the required matrix.
const BG_SURFACES = ['bg.canvas', 'bg.surface', 'bg.muted', 'bg.subtle'] as const;
const TEXT_ROLES = ['text.primary', 'text.secondary', 'text.link', 'text.danger'] as const;
// `icon.{info,tip,warning}` are the status accents a Callout draws on neutral surfaces.
const ICON_ROLES = ['icon.default', 'icon.muted', 'icon.info', 'icon.tip', 'icon.warning'] as const;
const PAPER_BACKGROUNDS = [
  'neutral',
  'primary',
  'success',
  'warning',
  'danger',
  'info',
  'lined',
].map((tone) => `paper.${tone}`);
const PAPER_TEXT_ROLES = ['text.primary', 'text.secondary'] as const;
const BORDER_INFO_ROLES = [
  'border.focus',
  'border.danger',
  'border.info',
  'border.tip',
  'border.warning',
] as const;

// Text drawn on filled semantic backgrounds (its own foreground/background pair).
const ON_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['text.onPrimary', 'bg.primary.default'],
  ['text.onPrimary', 'bg.primary.hover'],
  ['text.onPrimary', 'bg.primary.active'],
  ['text.onDanger', 'bg.danger.default'],
  ['text.onDanger', 'bg.danger.hover'],
  ['text.onDanger', 'bg.danger.active'],
  ['text.onSuccess', 'bg.success.default'],
  ['text.onSuccess', 'bg.success.hover'],
  ['text.onWarning', 'bg.warning.default'],
  ['text.onWarning', 'bg.warning.hover'],
  ['text.onInfo', 'bg.info.default'],
  ['text.onInfo', 'bg.info.hover'],
  ['text.onTip', 'bg.tip.default'],
  ['text.onTip', 'bg.tip.hover'],
];

interface Pair {
  fg: string;
  bg: string;
  min: number;
}

function contrastMatrix(): Pair[] {
  const pairs: Pair[] = [];
  for (const text of TEXT_ROLES) {
    for (const bg of BG_SURFACES) {
      pairs.push({ fg: text, bg, min: 4.5 });
    }
  }
  for (const icon of ICON_ROLES) {
    for (const bg of BG_SURFACES) {
      pairs.push({ fg: icon, bg, min: 3 });
    }
  }
  for (const border of BORDER_INFO_ROLES) {
    for (const bg of BG_SURFACES) {
      pairs.push({ fg: border, bg, min: 3 });
    }
  }
  for (const [fg, bg] of ON_PAIRS) {
    pairs.push({ fg, bg, min: 4.5 });
  }
  for (const text of PAPER_TEXT_ROLES) {
    for (const bg of PAPER_BACKGROUNDS) {
      pairs.push({ fg: text, bg, min: 4.5 });
    }
  }
  return pairs;
}

describe('alias resolution', () => {
  for (const theme of THEMES) {
    it(`every reference resolves (${theme})`, () => {
      const map = themeMap(theme);
      for (const [tokenPath, entry] of map) {
        for (const ref of referencesIn(entry.value)) {
          expect(map.has(ref), `${tokenPath} → {${ref}} is dangling`).toBe(true);
        }
      }
    });
  }
});

describe('tier boundaries', () => {
  const allowed: Record<Tier, Tier[]> = {
    ref: [],
    sys: ['ref'],
    comp: ['sys'],
  };
  for (const theme of THEMES) {
    it(`tokens only reference the tier directly below (${theme})`, () => {
      const map = themeMap(theme);
      for (const [tokenPath, entry] of map) {
        const fromTier = tierOf(tokenPath);
        for (const ref of referencesIn(entry.value)) {
          const toTier = tierOf(ref);
          expect(
            allowed[fromTier].includes(toTier),
            `${tokenPath} (${fromTier}) illegally references ${ref} (${toTier})`,
          ).toBe(true);
        }
      }
    });
  }

  it('ref tokens are pure values (reference nothing)', () => {
    const map = themeMap('light');
    for (const [tokenPath, entry] of map) {
      if (tierOf(tokenPath) === 'ref') {
        expect(referencesIn(entry.value).length, `${tokenPath} must be a literal`).toBe(0);
      }
    }
  });
});

describe('no circular references', () => {
  for (const theme of THEMES) {
    it(`reference graph is acyclic (${theme})`, () => {
      const map = themeMap(theme);
      const state = new Map<string, 'visiting' | 'done'>();
      const walk = (node: string): void => {
        const current = state.get(node);
        if (current === 'done') {
          return;
        }
        expect(current, `cycle through ${node}`).not.toBe('visiting');
        state.set(node, 'visiting');
        const entry = map.get(node);
        if (entry) {
          for (const ref of referencesIn(entry.value)) {
            walk(ref);
          }
        }
        state.set(node, 'done');
      };
      for (const tokenPath of map.keys()) {
        walk(tokenPath);
      }
    });
  }
});

describe('theme parity', () => {
  function semanticKeys(theme: Theme): string[] {
    const map: TokenMap = new Map();
    flatten(JSON.parse(readFileSync(themeFile(theme), 'utf8')), '', undefined, map);
    return [...map.keys()].sort();
  }

  it('light and dark define an identical set of semantic keys', () => {
    const light = semanticKeys('light');
    const dark = semanticKeys('dark');
    const onlyLight = light.filter((key) => !dark.includes(key));
    const onlyDark = dark.filter((key) => !light.includes(key));
    expect(onlyLight, `keys missing from dark.json: ${onlyLight.join(', ')}`).toEqual([]);
    expect(onlyDark, `keys missing from light.json: ${onlyDark.join(', ')}`).toEqual([]);
  });
});

describe('WCAG 2.1 AA contrast', () => {
  for (const theme of THEMES) {
    const map = themeMap(theme);
    for (const pair of contrastMatrix()) {
      it(`${theme}: ${pair.fg} on ${pair.bg} ≥ ${pair.min}:1`, () => {
        const ratio = contrast(
          resolve(`sys.color.${pair.fg}`, map),
          resolve(`sys.color.${pair.bg}`, map),
        );
        expect(ratio).toBeGreaterThanOrEqual(pair.min);
      });
    }
  }
});

// --- Component control contrast ---
//
// Pairings that only exist inside a component: a foreground drawn on a comp
// fill. WCAG 1.4.11 asks 3:1 for the state-bearing parts of a control (the
// Switch thumb on its track, the Checkbox mark on its box); a label on a filled
// Button is text, so it needs 4.5:1.
const COMP_PAIRS: ReadonlyArray<Pair> = [
  // GHD-98: the off thumb must read against the off track, and the on thumb
  // against the on track (rest and hover).
  { fg: 'switch.thumb.color.default', bg: 'switch.bg.off.default', min: 3 },
  { fg: 'switch.thumb.color.checked', bg: 'switch.bg.on.default', min: 3 },
  { fg: 'switch.thumb.color.checked', bg: 'switch.bg.on.hover', min: 3 },
  // GHD-97: the check and the indeterminate (mixed) mark sit on the checked fill.
  { fg: 'checkbox.mark', bg: 'checkbox.bg.checked.default', min: 3 },
  { fg: 'checkbox.mark', bg: 'checkbox.bg.checked.hover', min: 3 },
  // GHD-99: the label of a solid-filled Button, at rest and pressed.
  { fg: 'button.text.primary', bg: 'button.bg.primary.default', min: 4.5 },
  { fg: 'button.text.primary', bg: 'button.bg.primary.hover', min: 4.5 },
  { fg: 'button.text.primary', bg: 'button.bg.primary.active', min: 4.5 },
  { fg: 'button.text.danger', bg: 'button.bg.danger.default', min: 4.5 },
  { fg: 'button.text.danger', bg: 'button.bg.danger.hover', min: 4.5 },
  { fg: 'button.text.danger', bg: 'button.bg.danger.active', min: 4.5 },
  // GHD-106: the weekday headers and the other-month days are active text on
  // the Calendar surface (disabled dates use text.disabled and are exempt).
  { fg: 'calendar.text.default', bg: 'calendar.bg', min: 4.5 },
  { fg: 'calendar.text.muted', bg: 'calendar.bg', min: 4.5 },
  { fg: 'datePicker.text.placeholder', bg: 'datePicker.field.bg.default', min: 4.5 },
  // GHD-106: text drawn on a sketch fill. axe-core cannot see the fill (it
  // mis-orders the fill's negative-z SVG behind the page background), so the
  // React Storybook measures text on a sketch fill against the fill itself, and
  // the default pairings are guaranteed here. Enabled states only (disabled is exempt).
  // A `sys.` path names a sys token directly; anything else is under `comp.`.
  { fg: 'tabs.tab.text.selected', bg: 'tabs.tab.bg.selected', min: 4.5 },
  { fg: 'select.trigger.text.default', bg: 'select.trigger.bg.default', min: 4.5 },
  { fg: 'select.trigger.text.placeholder', bg: 'select.trigger.bg.default', min: 4.5 },
  // Menu and NavigationMenu triggers both draw comp.menu.trigger.
  { fg: 'menu.trigger.text.default', bg: 'menu.trigger.bg.default', min: 4.5 },
  { fg: 'inputOtp.text.value', bg: 'inputOtp.cell.bg.default', min: 4.5 },
  { fg: 'datePicker.text.value', bg: 'datePicker.field.bg.default', min: 4.5 },
  { fg: 'badge.text.neutral', bg: 'badge.bg.neutral', min: 4.5 },
  { fg: 'badge.text.primary', bg: 'badge.bg.primary', min: 4.5 },
  { fg: 'badge.text.success', bg: 'badge.bg.success', min: 4.5 },
  { fg: 'badge.text.warning', bg: 'badge.bg.warning', min: 4.5 },
  { fg: 'badge.text.danger', bg: 'badge.bg.danger', min: 4.5 },
  { fg: 'badge.text.info', bg: 'badge.bg.info', min: 4.5 },
  { fg: 'bubble.text.received', bg: 'bubble.bg.received', min: 4.5 },
  { fg: 'bubble.text.sent', bg: 'bubble.bg.sent', min: 4.5 },
  { fg: 'pagination.item.text.default', bg: 'pagination.item.bg.default', min: 4.5 },
  { fg: 'pagination.item.text.selected', bg: 'pagination.item.bg.selected', min: 4.5 },
  { fg: 'toggle.text.default', bg: 'toggle.bg.default', min: 4.5 },
  { fg: 'toggle.text.default', bg: 'toggle.bg.hover', min: 4.5 },
  { fg: 'toggle.text.pressed', bg: 'toggle.bg.pressed', min: 4.5 },
  { fg: 'tooltip.text', bg: 'tooltip.bg', min: 4.5 },
  { fg: 'popover.text', bg: 'popover.bg', min: 4.5 },
  { fg: 'hoverCard.text', bg: 'hoverCard.bg', min: 4.5 },
  { fg: 'combobox.text.value', bg: 'combobox.bg.default', min: 4.5 },
  // GHD-110: the listbox draws option labels on the listbox and the option fills,
  // and the no-results message on the listbox (React used `opacity: 0.7` before).
  // The React Native search field also draws its value on the listbox.
  { fg: 'combobox.text.value', bg: 'combobox.listbox.bg', min: 4.5 },
  { fg: 'combobox.text.value', bg: 'combobox.option.bg.hover', min: 4.5 },
  { fg: 'combobox.option.text.selected', bg: 'combobox.option.bg.selected', min: 4.5 },
  { fg: 'combobox.text.empty', bg: 'combobox.listbox.bg', min: 4.5 },
  { fg: 'toast.text.title', bg: 'toast.bg', min: 4.5 },
  { fg: 'modal.text.title', bg: 'modal.panel.bg', min: 4.5 },
  { fg: 'alertDialog.text.title', bg: 'alertDialog.bg', min: 4.5 },
  { fg: 'alert.text.title', bg: 'alert.bg', min: 4.5 },
  { fg: 'card.text.title', bg: 'card.bg.default', min: 4.5 },
  { fg: 'card.text.title', bg: 'card.bg.muted', min: 4.5 },
  { fg: 'toast.text.body', bg: 'toast.bg', min: 4.5 },
  { fg: 'modal.text.body', bg: 'modal.panel.bg', min: 4.5 },
  { fg: 'alertDialog.text.body', bg: 'alertDialog.bg', min: 4.5 },
  { fg: 'alert.text.body', bg: 'alert.bg', min: 4.5 },
  { fg: 'card.text.body', bg: 'card.bg.default', min: 4.5 },
  { fg: 'card.text.body', bg: 'card.bg.muted', min: 4.5 },
  { fg: 'callout.text.heading', bg: 'callout.bg', min: 4.5 },
  { fg: 'callout.text.body', bg: 'callout.bg', min: 4.5 },
  { fg: 'menu.item.text.default', bg: 'menu.item.bg.default', min: 4.5 },
  { fg: 'menu.item.text.default', bg: 'menu.item.bg.highlighted', min: 4.5 },
  { fg: 'kbd.text', bg: 'kbd.bg', min: 4.5 },
  { fg: 'attachment.text.name', bg: 'attachment.bg.default', min: 4.5 },
  { fg: 'attachment.text.name', bg: 'attachment.bg.hover', min: 4.5 },
  { fg: 'attachment.text.meta', bg: 'attachment.bg.default', min: 4.5 },
  { fg: 'attachment.text.meta', bg: 'attachment.bg.hover', min: 4.5 },
  { fg: 'table.text.header', bg: 'table.bg', min: 4.5 },
  { fg: 'table.text.cell', bg: 'table.bg', min: 4.5 },
  { fg: 'accordion.text.header', bg: 'accordion.bg', min: 4.5 },
  { fg: 'accordion.text.content', bg: 'accordion.bg', min: 4.5 },
  { fg: 'input.text.value', bg: 'input.bg.default', min: 4.5 },
  { fg: 'input.text.placeholder', bg: 'input.bg.default', min: 4.5 },
  { fg: 'input.text.danger', bg: 'input.bg.default', min: 4.5 },
  { fg: 'textarea.text.value', bg: 'textarea.bg.default', min: 4.5 },
  { fg: 'textarea.text.placeholder', bg: 'textarea.bg.default', min: 4.5 },
  { fg: 'textarea.text.danger', bg: 'textarea.bg.default', min: 4.5 },
  // GHD-108: placeholder text on each field. Input and Textarea pairs are above (GHD-106).
  { fg: 'inputGroup.text.placeholder', bg: 'inputGroup.bg.default', min: 4.5 },
  // An input can stay enabled inside a disabled group (React and RN `disabled={false}`,
  // a WC slotted input without `disabled`), so its placeholder is drawn on the disabled fill.
  { fg: 'inputGroup.text.placeholder', bg: 'inputGroup.bg.disabled', min: 4.5 },
  { fg: 'combobox.text.placeholder', bg: 'combobox.bg.default', min: 4.5 },
  // The React Native search field sits in the listbox panel, not on the trigger field.
  { fg: 'combobox.text.placeholder', bg: 'combobox.listbox.bg', min: 4.5 },
  { fg: 'command.input.placeholder', bg: 'command.bg', min: 4.5 },
  { fg: 'nativeSelect.text.value', bg: 'nativeSelect.bg.default', min: 4.5 },
  { fg: 'nativeSelect.text.placeholder', bg: 'nativeSelect.bg.default', min: 4.5 },
  { fg: 'nativeSelect.text.danger', bg: 'nativeSelect.bg.default', min: 4.5 },
  { fg: 'inputGroup.text.value', bg: 'inputGroup.bg.default', min: 4.5 },
  // The addon has no fill of its own: it is drawn on the group's sketch fill.
  { fg: 'inputGroup.addon.text', bg: 'inputGroup.bg.default', min: 4.5 },
  { fg: 'sys.color.text.primary', bg: 'drawer.bg', min: 4.5 },
  { fg: 'sys.color.text.primary', bg: 'sheet.bg', min: 4.5 },
];

describe('component control contrast', () => {
  for (const theme of THEMES) {
    const map = themeMap(theme);
    for (const pair of COMP_PAIRS) {
      const fg = pair.fg.startsWith('sys.') ? pair.fg : `comp.${pair.fg}`;
      const bg = pair.bg.startsWith('sys.') ? pair.bg : `comp.${pair.bg}`;
      it(`${theme}: ${fg} on ${bg} ≥ ${pair.min}:1`, () => {
        const ratio = contrast(resolve(fg, map), resolve(bg, map));
        expect(ratio).toBeGreaterThanOrEqual(pair.min);
      });
    }
  }
});

// --- Decorative non-text contrast: card tape ---
//
// The tape fastener is decorative (no WCAG 1.4.11 requirement), but it must
// still read as tape. Its fill is drawn at `comp.card.fastener.tape.opacity`,
// so the composited colour is checked against every surface it can overlap:
// every neutral background surface and every paper background. 1.5:1 keeps
// it visible without turning the hand-made tape into a solid UI element.
const TAPE_MIN_CONTRAST = 1.5;
const TAPE_SURFACES = [...BG_SURFACES, ...PAPER_BACKGROUNDS];

function composite(fg: string, bg: string, alpha: number): string {
  const front = rgb(fg);
  const back = rgb(bg);
  return `#${front
    .map((value, i) =>
      Math.round(value * alpha + (back[i] as number) * (1 - alpha))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

describe('card tape visibility', () => {
  for (const theme of THEMES) {
    const map = themeMap(theme);
    const tape = resolve('comp.card.fastener.tape.bg', map);
    const alpha = Number(resolve('comp.card.fastener.tape.opacity', map));
    for (const surface of TAPE_SURFACES) {
      it(`${theme}: tape on ${surface} ≥ ${TAPE_MIN_CONTRAST}:1`, () => {
        const bg = resolve(`sys.color.${surface}`, map);
        expect(contrast(composite(tape, bg, alpha), bg)).toBeGreaterThanOrEqual(TAPE_MIN_CONTRAST);
      });
    }
  }
});

// GHD-74: the Card corner radius is md on every platform, owned by the comp token.
describe('card radius', () => {
  for (const theme of THEMES) {
    it(`${theme}: comp.card.radius aliases sys.radius.md`, () => {
      const map = themeMap(theme);
      expect(map.get('comp.card.radius')?.value).toBe('{sys.radius.md}');
      expect(resolve('comp.card.radius', map)).toBe(resolve('sys.radius.md', map));
    });
  }
});

describe('token map integrity & orphans', () => {
  it('loads a non-empty token map with the expected core roles', () => {
    const map = themeMap('light');
    // A glob/path regression that returns zero (or too few) tokens must FAIL here.
    expect(map.size).toBeGreaterThan(100);
    for (const required of [
      'ref.palette.brand.500',
      'sys.color.bg.surface',
      'sys.color.text.primary',
      'sys.sketch.roughness',
      'comp.button.bg.primary.default',
    ]) {
      expect(map.has(required), `missing required token ${required}`).toBe(true);
    }
  });

  it('reports ref tokens that no sys/comp token consumes (warning only)', () => {
    const referenced = new Set<string>();
    for (const theme of THEMES) {
      for (const [, entry] of themeMap(theme)) {
        for (const ref of referencesIn(entry.value)) {
          referenced.add(ref);
        }
      }
    }
    const map = themeMap('light');
    const orphans = [...map.keys()].filter(
      (tokenPath) => tierOf(tokenPath) === 'ref' && !referenced.has(tokenPath),
    );
    if (orphans.length > 0) {
      // Orphan ref tokens are allowed (palette completeness) — warn, do not fail.
      console.warn(`[tokens] ${orphans.length} orphan ref token(s):\n  ${orphans.join('\n  ')}`);
    }
    expect(referenced.size).toBeGreaterThan(0);
  });
});

describe('filled toggle and paper marker (GHD-77)', () => {
  const comp = loadFiles(COMP_FILES);

  it('fills a pressed Toggle like a primary Button', () => {
    expect(comp.get('comp.toggle.bg.pressed')?.value).toBe('{sys.color.bg.primary.default}');
    expect(comp.get('comp.toggle.text.pressed')?.value).toBe('{sys.color.text.onPrimary}');
  });

  const markerPaper = {
    default: 'warning',
    success: 'success',
    info: 'info',
    danger: 'danger',
  } as const;

  for (const [variant, tone] of Object.entries(markerPaper)) {
    it(`highlights the ${variant} Marker with the light paper ${tone} tone`, () => {
      expect(comp.get(`comp.marker.color.${variant}`)?.value).toBe(`{sys.color.paper.${tone}}`);
    });

    for (const theme of THEMES) {
      it(`${theme}: text.primary on the ${variant} Marker ≥ 4.5:1`, () => {
        const map = themeMap(theme);
        const ratio = contrast(
          resolve('sys.color.text.primary', map),
          resolve(`comp.marker.color.${variant}`, map),
        );
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
