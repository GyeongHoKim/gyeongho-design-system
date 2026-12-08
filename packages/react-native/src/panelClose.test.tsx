import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { Platform, Pressable, Modal as RNModal, TextInput } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PanelCloseButton } from './panelClose.js';
import { lightTheme, renderWithTheme } from './test-utils.js';
import { Box, Text } from './theme/primitives.js';

const webOS = Platform.OS;

function setOS(os: string) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

/** A panel in a Modal, as the GHDS overlays render one, with the close button last. */
function Panel({
  focusable = false,
  autoFocusInput = false,
  onClose = () => {},
}: {
  focusable?: boolean;
  autoFocusInput?: boolean;
  onClose?: () => void;
}) {
  return (
    <RNModal visible transparent accessibilityLabel="Panel" onRequestClose={onClose}>
      <Box testID="panel">
        <Text>Some text</Text>
        {focusable && (
          <Pressable accessibilityRole="button" accessibilityLabel="Action" onPress={() => {}} />
        )}
        {autoFocusInput && <TextInput accessibilityLabel="Name" autoFocus />}
        <PanelCloseButton label="Close panel" onPress={onClose} />
      </Box>
    </RNModal>
  );
}

/** A panel that its close button removes and an Open button shows again. */
function Toggle() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open"
        onPress={() => setOpen(true)}
      />
      {open && <Panel onClose={() => setOpen(false)} />}
    </>
  );
}

function isVisuallyHidden(element: HTMLElement): boolean {
  const wrapper = element.parentElement;
  return wrapper?.style.position === 'absolute' && wrapper.style.opacity === '0';
}

// react-native-web renders a Modal as an `aria-modal` dialog, so screen readers
// skip what is behind it, including the scrim, which takes no focus on the web.
// Keyboard users close a panel with Escape; touch screen reader users have no
// Escape key and need a control in the panel (GHD-120).
describe('PanelCloseButton (GHD-120)', () => {
  afterEach(() => setOS(webOS));

  it('is a button named by its label inside the dialog on the web', async () => {
    renderWithTheme(<Panel />);
    const dialog = await screen.findByRole('dialog', { name: 'Panel' });
    expect(dialog).toContainElement(screen.getByRole('button', { name: 'Close panel' }));
  });

  it('calls onPress when pressed', async () => {
    const onClose = vi.fn();
    renderWithTheme(<Panel focusable onClose={onClose} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Close panel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('is visually hidden until it takes the focus, and hidden again after', async () => {
    renderWithTheme(<Panel focusable />);
    const close = await screen.findByRole('button', { name: 'Close panel' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Action' })).toHaveFocus());
    expect(isVisuallyHidden(close)).toBe(true);

    act(() => close.focus());
    expect(isVisuallyHidden(close)).toBe(false);

    act(() => screen.getByRole('button', { name: 'Action' }).focus());
    expect(isVisuallyHidden(close)).toBe(true);
  });

  // The Modal's focus trap focuses the first element in it whose focus() works.
  it('leaves the initial focus on the first control before it', async () => {
    renderWithTheme(<Panel focusable />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Action' })).toHaveFocus());
  });

  // With nothing else to focus, the trap would focus the close button and
  // show it as the panel opens. React focuses the panel itself then.
  it('hands the initial focus to the panel when nothing else in it takes focus', async () => {
    renderWithTheme(<Panel />);
    const panel = await screen.findByTestId('panel');
    await waitFor(() => expect(panel).toHaveFocus());
    expect(panel).toHaveAttribute('tabindex', '-1');
    expect(isVisuallyHidden(screen.getByRole('button', { name: 'Close panel' }))).toBe(true);
  });

  // The panel is not a control: the browser's focus ring around it showed as
  // an outline on every panel with only text in it (reg-suit, GHD-120).
  it('draws no focus ring around the panel while it holds the focus', async () => {
    renderWithTheme(<Panel />);
    const panel = await screen.findByTestId('panel');
    await waitFor(() => expect(panel).toHaveFocus());
    expect(panel.style.outlineStyle).toBe('none');

    act(() => screen.getByRole('button', { name: 'Close panel' }).focus());
    expect(panel.style.outlineStyle).toBe('');
  });

  // Revealed in the panel's flow, it made the panel taller, which could push
  // the button past the window edge, and below a calendar it sat over the
  // page with no background of its own.
  it('shows the focused button over the panel corner, on its own surface', async () => {
    renderWithTheme(<Panel focusable />);
    const close = await screen.findByRole('button', { name: 'Close panel' });
    act(() => close.focus());
    const wrapper = close.parentElement;
    expect(wrapper?.style.position).toBe('absolute');
    expect(wrapper?.style.right).not.toBe('');
    expect(wrapper?.style.bottom).not.toBe('');
    expect(close).toHaveStyle({ backgroundColor: lightTheme.colors.bgSurface });
  });

  // The field took the focus before the button listened for the opening focus.
  it('lets Tab reach it from a field that an app focuses as the panel opens', async () => {
    renderWithTheme(<Panel autoFocusInput />);
    const input = await screen.findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(input).toHaveFocus());

    const close = screen.getByRole('button', { name: 'Close panel' });
    act(() => close.focus());
    await act(async () => {});
    expect(close).toHaveFocus();
  });

  it('takes the panel out of focus again once the focus leaves it', async () => {
    renderWithTheme(<Panel />);
    const panel = await screen.findByTestId('panel');
    await waitFor(() => expect(panel).toHaveFocus());

    const close = screen.getByRole('button', { name: 'Close panel' });
    act(() => close.focus());
    expect(close).toHaveFocus();
    expect(panel).not.toHaveAttribute('tabindex');
    expect(isVisuallyHidden(close)).toBe(false);
  });

  it('renders nothing on iOS and Android, where the scrim is the Close button', () => {
    for (const os of ['ios', 'android']) {
      setOS(os);
      const { unmount } = renderWithTheme(
        <PanelCloseButton label="Close panel" onPress={() => {}} />,
      );
      expect(screen.queryByRole('button', { name: 'Close panel' })).toBeNull();
      unmount();
    }
  });

  it('keeps working when the panel opens again', async () => {
    renderWithTheme(<Toggle />);
    fireEvent.click(await screen.findByRole('button', { name: 'Close panel' }));
    await waitFor(() => expect(screen.queryByTestId('panel')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const panel = await screen.findByTestId('panel');
    await waitFor(() => expect(panel).toHaveFocus());
  });
});
