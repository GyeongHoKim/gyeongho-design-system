import { Platform } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Drawer } from './components/Drawer.js';
import { Modal } from './components/Modal.js';
import { Sheet } from './components/Sheet.js';
import { renderWithTheme } from './test-utils.js';
import { Text } from './theme/primitives.js';

// Surface the native-only `accessible` prop, which react-native-web drops (GHD-87).
vi.mock('./theme/primitives.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./theme/primitives.js')>()),
  Box: (await import('./test/native-a11y.js')).NativeA11yBox,
}));

/** The views VoiceOver reads, apart from texts and buttons, which are always read. */
function accessibleViews(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-accessible="true"]')];
}

describe.each([
  ['Modal', Modal],
  ['Sheet', Sheet],
  ['Drawer', Drawer],
])('the name of a %s without a title (GHD-138)', (_name, Panel) => {
  const webOS = Platform.OS;
  const setOS = (value: string) =>
    Object.defineProperty(Platform, 'OS', { value, configurable: true });
  afterEach(() => setOS(webOS));

  const render = (title?: string) =>
    renderWithTheme(
      <Panel open onClose={() => {}} title={title} accessibilityLabel="Quick actions">
        <Text>Body</Text>
      </Panel>,
    );

  // iOS reads the label of a View only when it is `accessible`, but an `accessible` panel
  // would hide the controls in it, so an element of its own carries the name.
  it('is read by VoiceOver from an element before the content on iOS', () => {
    setOS('ios');
    const { getByText } = render();
    const [name, ...others] = accessibleViews();
    expect(others).toEqual([]);
    expect(name).toHaveAttribute('aria-label', 'Quick actions');
    expect(name).toBeEmptyDOMElement();
    expect(name?.compareDocumentPosition(getByText('Body'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    // VoiceOver skips a view that is fully transparent.
    expect(name?.style.opacity).toBe('');
  });

  it('adds no element on iOS when the title, which is read, names the panel', () => {
    setOS('ios');
    render('Settings');
    expect(accessibleViews()).toEqual([]);
  });

  it.each(['web', 'android'])('adds no element on %s, which reads the label of the panel', (os) => {
    setOS(os);
    render();
    expect(accessibleViews()).toEqual([]);
  });
});
