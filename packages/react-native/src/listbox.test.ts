import { Platform } from 'react-native';
import { afterEach, describe, expect, it } from 'vitest';
import { comboboxControlsProps, listboxRoleProps, optionRoleProps } from './listbox.js';

const webOS = Platform.OS;

function setOS(os: string) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

describe('listbox roles (GHD-113)', () => {
  afterEach(() => setOS(webOS));

  it('gives the web target a listbox of options', () => {
    setOS('web');
    expect(listboxRoleProps('lb')).toEqual({ role: 'listbox', id: 'lb' });
    expect(optionRoleProps()).toEqual({ role: 'option' });
  });

  // Android maps no native role for `option`, and iOS gives `option` and
  // `menuitem` the same traits, so native keeps the roles TalkBack announces.
  it.each(['ios', 'android'])('keeps the menu and menuitem roles on %s', (os) => {
    setOS(os);
    expect(listboxRoleProps('lb')).toEqual({ accessibilityRole: 'menu', id: 'lb' });
    expect(optionRoleProps()).toEqual({ accessibilityRole: 'menuitem' });
  });

  it('points an expanded web combobox at the listbox', () => {
    setOS('web');
    expect(comboboxControlsProps('lb', true)).toEqual({ 'aria-controls': 'lb' });
    expect(comboboxControlsProps('lb', false)).toEqual({});
  });

  it.each(['ios', 'android'])('adds no aria-controls on %s', (os) => {
    setOS(os);
    expect(comboboxControlsProps('lb', true)).toEqual({});
  });
});
