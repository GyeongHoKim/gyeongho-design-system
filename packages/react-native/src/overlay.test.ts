import { Platform } from 'react-native';
import { afterEach, describe, expect, it } from 'vitest';
import { disabledItemFocusProps, panelDialogProps } from './overlay.js';

const webOS = Platform.OS;

function setOS(os: string) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

describe('panel dialog props (GHD-117)', () => {
  afterEach(() => setOS(webOS));

  // react-native-web already renders the Modal overlay as the named dialog.
  it('makes the panel no dialog on the web', () => {
    setOS('web');
    expect(panelDialogProps('Settings', { modal: true })).toEqual({});
    expect(panelDialogProps('Profile', { modal: false })).toEqual({});
  });

  it.each(['ios', 'android'])('keeps a modal panel a named, modal dialog on %s', (os) => {
    setOS(os);
    expect(panelDialogProps('Settings', { modal: true })).toEqual({
      role: 'dialog',
      'aria-modal': true,
      accessibilityViewIsModal: true,
      accessibilityLabel: 'Settings',
    });
  });

  it.each(['ios', 'android'])('keeps a non-modal panel a named dialog on %s', (os) => {
    setOS(os);
    expect(panelDialogProps('Profile', { modal: false })).toEqual({
      role: 'dialog',
      accessibilityLabel: 'Profile',
    });
  });
});

describe('disabled item focus props (GHD-117, GHD-119)', () => {
  afterEach(() => setOS(webOS));

  // react-native-web leaves out `tabindex` for a value other than 0 or -1.
  it('takes a disabled item out of focus on the web', () => {
    setOS('web');
    expect(disabledItemFocusProps(true)).toEqual({ tabIndex: null });
    expect(disabledItemFocusProps(false)).toEqual({});
    expect(disabledItemFocusProps(undefined)).toEqual({});
  });

  it.each(['ios', 'android'])('changes nothing on %s', (os) => {
    setOS(os);
    expect(disabledItemFocusProps(true)).toEqual({});
  });
});
