import { rectangle } from '@ghds/sketch-core';
import { afterEach, describe, expect, it } from 'vitest';
import { GhAccordionItem } from '../components/accordion-item.js';
import { GhAlert } from '../components/alert.js';
import { GhAlertDialog } from '../components/alert-dialog.js';
import { GhButton } from '../components/button.js';
import { GhCalendar } from '../components/calendar.js';
import { GhCallout } from '../components/callout.js';
import { GhCheckbox } from '../components/checkbox.js';
import { GhCollapsible } from '../components/collapsible.js';
import { GhCombobox } from '../components/combobox.js';
import { GhCommand } from '../components/command.js';
import { GhContextMenu } from '../components/context-menu.js';
import { GhDatePicker } from '../components/date-picker.js';
import { GhDrawer } from '../components/drawer.js';
import { GhHoverCard } from '../components/hover-card.js';
import { GhInput } from '../components/input.js';
import { GhKbd } from '../components/kbd.js';
import { GhMenu } from '../components/menu.js';
import { GhModal } from '../components/modal.js';
import { GhNavMenu } from '../components/nav-menu.js';
import { GhNavigationMenu } from '../components/navigation-menu.js';
import { GhPaginationItem } from '../components/pagination-item.js';
import { GhPopover } from '../components/popover.js';
import { GhScrollArea } from '../components/scroll-area.js';
import { GhSelect } from '../components/select.js';
import { GhSheet } from '../components/sheet.js';
import { GhSidebar } from '../components/sidebar.js';
import { GhSwitch } from '../components/switch.js';
import { GhTab } from '../components/tab.js';
import { GhTable } from '../components/table.js';
import { GhTextarea } from '../components/textarea.js';
import { GhToast } from '../components/toast.js';
import { GhToggle } from '../components/toggle.js';
import { GhTooltip } from '../components/tooltip.js';
import type { SketchyBase } from '../sketchy-base.js';
import { cleanup, mount, setSize, sketchParamsOf, strokePaths } from './fixture.js';

// These components have square backgrounds, so their outline is a plain
// rectangle over the measured box. rounded-outline.test.ts covers the rest.

const WIDTH = 120;
const HEIGHT = 40;
const SEED = 7;

const cases: Array<[name: string, create: () => SketchyBase]> = [
  ['gh-accordion-item', () => new GhAccordionItem()],
  ['gh-alert', () => new GhAlert()],
  ['gh-alert-dialog', () => new GhAlertDialog()],
  ['gh-button', () => new GhButton()],
  ['gh-calendar', () => new GhCalendar()],
  ['gh-callout', () => new GhCallout()],
  ['gh-checkbox', () => new GhCheckbox()],
  [
    'gh-collapsible (open)',
    () => {
      const el = new GhCollapsible();
      el.open = true;
      return el;
    },
  ],
  ['gh-combobox', () => new GhCombobox()],
  ['gh-command', () => new GhCommand()],
  ['gh-context-menu', () => new GhContextMenu()],
  ['gh-date-picker', () => new GhDatePicker()],
  ['gh-drawer', () => new GhDrawer()],
  ['gh-hover-card', () => new GhHoverCard()],
  ['gh-input', () => new GhInput()],
  ['gh-kbd', () => new GhKbd()],
  ['gh-menu', () => new GhMenu()],
  ['gh-modal', () => new GhModal()],
  ['gh-nav-menu', () => new GhNavMenu()],
  ['gh-navigation-menu', () => new GhNavigationMenu()],
  ['gh-pagination-item', () => new GhPaginationItem()],
  ['gh-popover', () => new GhPopover()],
  ['gh-scroll-area', () => new GhScrollArea()],
  ['gh-select', () => new GhSelect()],
  ['gh-sheet', () => new GhSheet()],
  ['gh-sidebar', () => new GhSidebar()],
  ['gh-switch', () => new GhSwitch()],
  [
    'gh-tab (selected)',
    () => {
      const el = new GhTab();
      el.selected = true;
      return el;
    },
  ],
  ['gh-table', () => new GhTable()],
  ['gh-textarea', () => new GhTextarea()],
  ['gh-toast', () => new GhToast()],
  ['gh-toggle', () => new GhToggle()],
  ['gh-tooltip', () => new GhTooltip()],
];

describe('square sketch outlines', () => {
  afterEach(cleanup);

  for (const [name, create] of cases) {
    it(`${name} traces a rectangle over its measured box`, async () => {
      const el = await mount(create());
      el.seed = SEED;
      await setSize(el, WIDTH, HEIGHT);
      const expected = rectangle(0, 0, WIDTH, HEIGHT, { ...sketchParamsOf(el), seed: SEED });
      expect(strokePaths(el)).toEqual(expected.strokePaths);
    });
  }
});
