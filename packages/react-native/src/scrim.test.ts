import { Platform } from 'react-native';
import { afterEach, describe, expect, it } from 'vitest';
import { panelScrimProps } from './scrim.js';

const webOS = Platform.OS;

function setOS(os: string) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

describe('panel scrim (GHD-119)', () => {
  afterEach(() => setOS(webOS));

  // react-native-web leaves out `tabindex` for a value other than 0 or -1.
  it('takes no focus on the web', () => {
    setOS('web');
    expect(panelScrimProps()).toEqual({ accessibilityRole: 'none', tabIndex: null });
  });

  // `tabIndex={-1}` would become `focusable={false}`, which removes the click
  // listener Android uses to activate the button.
  it.each(['ios', 'android'])('is a Close button with its default focusability on %s', (os) => {
    setOS(os);
    const props = panelScrimProps();
    expect(props).toEqual({ accessibilityRole: 'button', accessibilityLabel: 'Close' });
    expect(props).not.toHaveProperty('tabIndex');
    expect(props).not.toHaveProperty('focusable');
  });

  // Each panel keeps the label its scrim had before (GHD-117).
  it.each(['ios', 'android'])('takes the label of the Close button on %s', (os) => {
    setOS(os);
    expect(panelScrimProps('Close dialog')).toEqual({
      accessibilityRole: 'button',
      accessibilityLabel: 'Close dialog',
    });
  });

  it('has no label on the web whatever label is passed', () => {
    setOS('web');
    expect(panelScrimProps('Close dialog')).toEqual({ accessibilityRole: 'none', tabIndex: null });
  });
});
