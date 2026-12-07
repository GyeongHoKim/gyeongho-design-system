import { act, render, renderHook } from '@testing-library/react';
import { createElement, Suspense, startTransition } from 'react';
import { Platform } from 'react-native';
import { afterEach, describe, expect, it } from 'vitest';
import { disabledItemFocusProps, panelDialogProps, useReturnFocusOnDismiss } from './overlay.js';

const webOS = Platform.OS;

/** Never resolves: a component that throws it suspends for good. */
const never = new Promise<never>(() => {});
function Suspends(): null {
  throw never;
}
/** A panel that suspends as it opens. */
function SuspendingPanel({ open }: { open: boolean }) {
  useReturnFocusOnDismiss(open);
  return open ? createElement(Suspends) : null;
}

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

describe('useReturnFocusOnDismiss (GHD-122)', () => {
  afterEach(() => setOS(webOS));

  it('returns the focus on the web when it was lost', () => {
    const before = document.createElement('button');
    document.body.append(before);
    before.focus();
    const { result, rerender } = renderHook(({ open }) => useReturnFocusOnDismiss(open), {
      initialProps: { open: false },
    });
    rerender({ open: true });
    before.blur();
    rerender({ open: false });
    result.current();
    expect(before).toHaveFocus();
    before.remove();
  });

  it('does nothing on iOS and Android, where there is no DOM focus', () => {
    setOS('ios');
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    const { result, rerender } = renderHook(({ open }) => useReturnFocusOnDismiss(open), {
      initialProps: { open: true },
    });
    outside.blur();
    rerender({ open: false });
    result.current();
    expect(document.activeElement).toBe(document.body);
    outside.remove();
  });

  it('leaves the focus on the web when it moved elsewhere', () => {
    const before = document.createElement('button');
    const elsewhere = document.createElement('button');
    document.body.append(before, elsewhere);
    before.focus();
    const { result, rerender } = renderHook(({ open }) => useReturnFocusOnDismiss(open), {
      initialProps: { open: false },
    });
    rerender({ open: true });
    elsewhere.focus();
    rerender({ open: false });
    result.current();
    expect(elsewhere).toHaveFocus();
    before.remove();
    elsewhere.remove();
  });

  // Safari does not focus a button on click, and `element.click()` never does.
  it('returns the focus to an explicit target when the opener never had it', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    const { result, rerender } = renderHook(
      ({ open }) => useReturnFocusOnDismiss(open, { current: trigger }),
      { initialProps: { open: false } },
    );
    rerender({ open: true });
    rerender({ open: false });
    result.current();
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('returns the focus when it unmounts after closing but before the dismissal', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const { rerender, unmount } = renderHook(({ open }) => useReturnFocusOnDismiss(open), {
      initialProps: { open: false },
    });
    rerender({ open: true });
    opener.blur();
    rerender({ open: false });
    unmount();
    expect(opener).toHaveFocus();
    opener.remove();
  });

  // A transition that opens the panel and then suspends never commits.
  it('ignores an open that never committed', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const view = render(
      createElement(Suspense, { fallback: null }, createElement(SuspendingPanel, { open: false })),
    );
    act(() => {
      startTransition(() => {
        view.rerender(
          createElement(
            Suspense,
            { fallback: null },
            createElement(SuspendingPanel, { open: true }),
          ),
        );
      });
    });
    opener.blur();
    view.unmount();
    expect(document.activeElement).toBe(document.body);
    opener.remove();
  });

  it('keeps the first opener when the panel reopens before it was dismissed', () => {
    const opener = document.createElement('button');
    const search = document.createElement('input');
    document.body.append(opener, search);
    opener.focus();
    const { result, rerender } = renderHook(({ open }) => useReturnFocusOnDismiss(open), {
      initialProps: { open: false },
    });
    rerender({ open: true });
    search.focus();
    rerender({ open: false });
    rerender({ open: true });
    search.remove();
    rerender({ open: false });
    result.current();
    expect(opener).toHaveFocus();
    opener.remove();
  });

  it('ignores a dismissal that arrives after the panel reopened', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const { result, rerender } = renderHook(({ open }) => useReturnFocusOnDismiss(open), {
      initialProps: { open: false },
    });
    rerender({ open: true });
    rerender({ open: false });
    rerender({ open: true });
    result.current(); // the first close's dismissal, late
    opener.blur();
    rerender({ open: false });
    result.current();
    expect(opener).toHaveFocus();
    opener.remove();
  });
});
