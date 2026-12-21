import { describe, expect, it } from 'vitest';
import {
  comboboxControlsProps,
  listboxRoleProps,
  optionRoleProps,
  placeListPanel,
} from './listbox.js';
import { setPlatformOS } from './test-utils.js';

describe('listbox roles (GHD-113)', () => {
  it('gives the web target a listbox of options', () => {
    expect(listboxRoleProps('lb')).toEqual({ role: 'listbox', id: 'lb' });
    expect(optionRoleProps()).toEqual({ role: 'option' });
  });

  // react-native-web gives a disabled Pressable `tabindex="-1"`, which the
  // Modal focus trap can still focus when Tab wraps around the panel. It
  // leaves out `tabindex` for a value other than 0 or -1 (GHD-119).
  it('takes a disabled web option out of focus', () => {
    expect(optionRoleProps(true)).toEqual({ role: 'option', tabIndex: null });
    expect(optionRoleProps(false)).toEqual({ role: 'option' });
  });

  // Android maps no native role for `option`, and iOS gives `option` and
  // `menuitem` the same traits, so native keeps the roles TalkBack announces.
  it.each(['ios', 'android'] as const)('keeps the menu and menuitem roles on %s', (os) => {
    setPlatformOS(os);
    expect(listboxRoleProps('lb')).toEqual({ accessibilityRole: 'menu', id: 'lb' });
    expect(optionRoleProps()).toEqual({ accessibilityRole: 'menuitem' });
    expect(optionRoleProps(true)).toEqual({ accessibilityRole: 'menuitem' });
  });

  it('points an expanded web combobox at the listbox', () => {
    expect(comboboxControlsProps('lb', true)).toEqual({ 'aria-controls': 'lb' });
    expect(comboboxControlsProps('lb', false)).toEqual({});
  });

  it.each(['ios', 'android'] as const)('adds no aria-controls on %s', (os) => {
    setPlatformOS(os);
    expect(comboboxControlsProps('lb', true)).toEqual({});
  });
});

describe('placeListPanel (GHD-121)', () => {
  // A 40-high trigger in an 800-high window, 4 from the panel and 8 from the edges.
  const space = { anchorHeight: 40, windowHeight: 800, gap: 4, edge: 8 };

  it('opens below the trigger when the list fits there', () => {
    expect(placeListPanel({ ...space, anchorTop: 100, listHeight: 200 })).toEqual({
      top: 144,
      maxHeight: 800 - 140 - 4 - 8,
      openAbove: false,
    });
  });

  it('opens above, ending just over the trigger, when the list only fits there', () => {
    expect(placeListPanel({ ...space, anchorTop: 600, listHeight: 300 })).toEqual({
      top: 600 - 4 - 300,
      maxHeight: 600 - 4 - 8,
      openAbove: true,
    });
  });

  it('stays below when the list fits nowhere but there is more room below', () => {
    const placement = placeListPanel({ ...space, anchorTop: 300, listHeight: 1000 });
    expect(placement).toEqual({ top: 344, maxHeight: 800 - 340 - 4 - 8, openAbove: false });
  });

  it('caps a list taller than the room above and puts the panel at the edge', () => {
    expect(placeListPanel({ ...space, anchorTop: 600, listHeight: 1000 })).toEqual({
      top: 8,
      maxHeight: 588,
      openAbove: true,
    });
  });

  it('never gives the panel a negative height', () => {
    // The trigger is taller than the window, so neither side has room.
    const placement = placeListPanel({ ...space, anchorTop: 0, windowHeight: 30, listHeight: 80 });
    expect(placement.maxHeight).toBe(0);
  });
});
