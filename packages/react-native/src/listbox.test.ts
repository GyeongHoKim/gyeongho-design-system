import { Platform } from 'react-native';
import { afterEach, describe, expect, it } from 'vitest';
import { comboboxControlsProps, listboxRoleProps } from './listbox.js';

const webOS = Platform.OS;

function setOS(os: string) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

describe('listboxRoleProps (GHD-113)', () => {
  afterEach(() => setOS(webOS));

  it('gives the web target role="listbox"', () => {
    setOS('web');
    expect(listboxRoleProps('lb')).toEqual({ role: 'listbox', id: 'lb' });
  });

  it.each(['ios', 'android'])('gives %s the native list role, never the unknown listbox', (os) => {
    setOS(os);
    expect(listboxRoleProps('lb')).toEqual({ accessibilityRole: 'list', id: 'lb' });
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
