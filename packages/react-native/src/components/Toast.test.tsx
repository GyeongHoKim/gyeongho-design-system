import { act, fireEvent, screen } from '@testing-library/react';
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, TextInput } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lightTheme, modalOverlay, renderWithTheme, setPlatformOS } from '../test-utils.js';
import { Button } from './Button.js';
import { Toast, Toaster, toast } from './Toast.js';

// Renders a text input with autoFocus when `showEditor()` is called, so a test
// can move the focus in the same commit that removes a toast.
let editorShown = false;
const editorListeners = new Set<() => void>();
function showEditor(shown: boolean) {
  editorShown = shown;
  for (const listener of editorListeners) listener();
}
function MaybeEditor() {
  const shown = useSyncExternalStore(
    (listener) => {
      editorListeners.add(listener);
      return () => editorListeners.delete(listener);
    },
    () => editorShown,
  );
  return shown ? <TextInput accessibilityLabel="Editor" autoFocus /> : null;
}

describe('Toast (per-item visual)', () => {
  it('renders the title, description and variant icon', () => {
    renderWithTheme(
      <Toast
        variant="success"
        title="Saved"
        description="All changes stored"
        onDismiss={() => {}}
      />,
    );
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('All changes stored')).toBeInTheDocument();
  });

  it('fires onDismiss from the close button', () => {
    const onDismiss = vi.fn();
    renderWithTheme(<Toast title="Hi" onDismiss={onDismiss} />);
    fireEvent.click(screen.getByLabelText('Dismiss'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('fills its container up to the theme toastMaxWidth', () => {
    renderWithTheme(<Toast title="Hi" testID="toast" />);
    const style = screen.getByTestId('toast').style;
    expect(style.width).toBe('100%');
    expect(style.maxWidth).toBe(`${lightTheme.toastMaxWidth}px`);
  });
});

describe('toast() system + Toaster', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    act(() => toast.dismissAll());
    vi.useRealTimers();
  });

  it('renders a toast fired imperatively', () => {
    renderWithTheme(<Toaster testID="toaster" />);
    expect(screen.queryByText('Hello')).toBeNull();
    act(() => {
      toast.success({ title: 'Hello', description: 'World', duration: 0 });
    });
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.getByText('World')).toBeInTheDocument();
  });

  it('auto-dismisses after the duration', () => {
    renderWithTheme(<Toaster testID="toaster" />);
    act(() => {
      toast({ title: 'Bye', duration: 4000 });
    });
    expect(screen.getByText('Bye')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.queryByText('Bye')).toBeNull();
  });

  it('dismisses by id', () => {
    renderWithTheme(<Toaster testID="toaster" />);
    let id = '';
    act(() => {
      id = toast({ title: 'Pinned', duration: 0 });
    });
    expect(screen.getByText('Pinned')).toBeInTheDocument();
    act(() => {
      toast.dismiss(id);
    });
    expect(screen.queryByText('Pinned')).toBeNull();
  });

  it('caps the visible stack at max but keeps newest', () => {
    renderWithTheme(<Toaster max={2} testID="toaster" />);
    act(() => {
      toast({ title: 'One', duration: 0 });
      toast({ title: 'Two', duration: 0 });
      toast({ title: 'Three', duration: 0 });
    });
    expect(screen.queryByText('One')).toBeNull();
    expect(screen.getByText('Two')).toBeInTheDocument();
    expect(screen.getByText('Three')).toBeInTheDocument();
  });
});

describe('Toaster entrance motion', () => {
  afterEach(() => {
    act(() => toast.dismissAll());
    vi.restoreAllMocks();
  });

  const showToast = async () => {
    renderWithTheme(<Toaster />);
    act(() => {
      toast({ title: 'Saved', duration: 0 });
    });
    await act(async () => {});
  };

  it('fades a toast in over the fast duration', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const timing = vi.spyOn(Animated, 'timing');
    await showToast();
    expect(timing).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, duration: lightTheme.animationDuration.fast }),
    );
    expect(screen.getByRole('status')).toBeVisible();
  });

  it('shows a toast without fading when motion is reduced', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timing = vi.spyOn(Animated, 'timing');
    await showToast();
    expect(timing).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeVisible();
  });

  // React Native rejects the query when its native accessibility module is
  // unavailable.
  it('shows a toast when the reduce-motion query fails', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockRejectedValue(null);
    await showToast();
    expect(screen.getByRole('status')).toBeVisible();
  });
});

// React and Web Components show toasts in a fixed region that leaves the page
// usable; a react-native `Modal` covers the page, traps the focus and, on the
// web, takes every click (GHD-124).
describe('Toaster is not modal (GHD-124)', () => {
  afterEach(() => act(() => toast.dismissAll()));

  const showToast = () => {
    renderWithTheme(
      <>
        <Button label="Save" onPress={() => {}} />
        <Toaster testID="toaster" />
      </>,
    );
    const save = screen.getByRole('button', { name: 'Save' });
    act(() => save.focus());
    act(() => {
      toast.success({ title: 'Saved', duration: 0 });
    });
    return save;
  };

  it('shows the toast without a modal overlay', () => {
    showToast();
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    expect(modalOverlay()).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('leaves the focus where it was', () => {
    const save = showToast();
    expect(save).toHaveFocus();
  });

  it('lets pointer events through its viewport to the page', () => {
    showToast();
    const viewport = screen.getByTestId('toaster');
    expect(getComputedStyle(viewport).position).toBe('fixed');
    expect(getComputedStyle(viewport).pointerEvents).toBe('none');
    expect(getComputedStyle(screen.getByRole('status')).pointerEvents).not.toBe('none');
  });

  // Each toast's row spans the region, wider than the card.
  it('lets pointer events through beside each toast', () => {
    showToast();
    const card = screen.getByRole('status');
    const row = card.parentElement as HTMLElement;
    expect(screen.getByTestId('toaster')).toContainElement(row);
    expect(getComputedStyle(row).pointerEvents).toBe('none');
    expect(getComputedStyle(card).pointerEvents).not.toBe('none');
  });

  // A react-native `Modal` sits above the app on iOS and Android and takes the
  // touches there too, so the region is a plain absolutely positioned view.
  it.each(['ios', 'android'] as const)('places the region over the app on %s', (os) => {
    setPlatformOS(os);
    showToast();
    expect(modalOverlay()).toBeNull();
    expect(getComputedStyle(screen.getByTestId('toaster')).position).toBe('absolute');
  });

  it('renders nothing while no toast is shown', () => {
    renderWithTheme(<Toaster testID="toaster" />);
    expect(screen.queryByTestId('toaster')).toBeNull();
  });
});

// Dismissing the toast that has the focus removes the focused button; the
// focus must go back to the page rather than to `body`, as in React and Web
// Components (GHD-126).
describe('Toaster focus on the web (GHD-126)', () => {
  afterEach(() => act(() => toast.dismissAll()));

  const setup = () => {
    renderWithTheme(
      <>
        <Button label="Save" onPress={() => {}} />
        <Toaster testID="toaster" />
      </>,
    );
    const save = screen.getByRole('button', { name: 'Save' });
    act(() => save.focus());
    let id = '';
    act(() => {
      id = toast.success({ title: 'Saved', duration: 0 });
    });
    return { save, id };
  };

  it('returns the focus to the page when the focused toast is dismissed', () => {
    const { save } = setup();
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    act(() => dismiss.focus());
    fireEvent.click(dismiss);
    expect(screen.queryByText('Saved')).toBeNull();
    expect(save).toHaveFocus();
  });

  it('returns the focus to the page when the focused toast goes away by itself', () => {
    const { save, id } = setup();
    act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
    act(() => toast.dismiss(id));
    expect(save).toHaveFocus();
  });

  it('leaves the focus alone when it already left the toasts', () => {
    const { save, id } = setup();
    act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
    act(() => save.focus());
    act(() => toast.dismiss(id));
    expect(save).toHaveFocus();
  });

  it('does not move the focus later after the user left the toast', () => {
    const { save } = setup();
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    act(() => dismiss.focus());
    act(() => dismiss.blur());
    act(() => {
      toast.info({ title: 'Another', duration: 0 });
    });
    expect(save).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });

  it('returns the focus to a control inside a shadow root', () => {
    const host = document.createElement('div');
    const inner = document.createElement('button');
    host.attachShadow({ mode: 'open' }).append(inner);
    document.body.append(host);
    renderWithTheme(<Toaster />);
    act(() => inner.focus());
    let id = '';
    act(() => {
      id = toast.success({ title: 'Saved', duration: 0 });
    });
    act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
    act(() => toast.dismiss(id));
    expect(host.shadowRoot?.activeElement).toBe(inner);
    host.remove();
  });

  it('forgets the removed toast when the focus moved elsewhere in the same commit', () => {
    renderWithTheme(
      <>
        <Button label="Save" onPress={() => {}} />
        <MaybeEditor />
        <Toaster />
      </>,
    );
    const save = screen.getByRole('button', { name: 'Save' });
    act(() => save.focus());
    let id = '';
    act(() => {
      id = toast.success({ title: 'Saved', duration: 0 });
    });
    act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
    act(() => {
      toast.dismiss(id);
      showEditor(true);
    });
    const editor = screen.getByRole('textbox', { name: 'Editor' });
    expect(editor).toHaveFocus();
    act(() => editor.blur());
    act(() => {
      toast.info({ title: 'Another', duration: 0 });
    });
    expect(save).not.toHaveFocus();
    act(() => showEditor(false));
  });

  it('returns the focus to a control in the same shadow root as the toaster', () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const trigger = document.createElement('button');
    const container = document.createElement('div');
    root.append(trigger, container);
    document.body.append(host);
    renderWithTheme(<Toaster />, undefined, { container });
    act(() => trigger.focus());
    let id = '';
    act(() => {
      id = toast.success({ title: 'Saved', duration: 0 });
    });
    const dismiss = root.querySelector<HTMLElement>('[aria-label="Dismiss"]');
    act(() => dismiss?.focus());
    act(() => toast.dismiss(id));
    expect(root.activeElement).toBe(trigger);
    host.remove();
  });

  it('returns the focus in the document the toaster renders into', () => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const frameDoc = frame.contentDocument as Document;
    const trigger = frameDoc.createElement('button');
    const container = frameDoc.createElement('div');
    frameDoc.body.append(trigger, container);
    renderWithTheme(<Toaster />, undefined, { container, baseElement: frameDoc.body });
    act(() => trigger.focus());
    let id = '';
    act(() => {
      id = toast.success({ title: 'Saved', duration: 0 });
    });
    act(() => frameDoc.querySelector<HTMLElement>('[aria-label="Dismiss"]')?.focus());
    act(() => toast.dismiss(id));
    expect(frameDoc.activeElement).toBe(trigger);
    frame.remove();
  });

  it('returns the focus to a control in an outer shadow root', () => {
    const outer = document.createElement('div');
    const outerRoot = outer.attachShadow({ mode: 'open' });
    const trigger = document.createElement('button');
    const inner = document.createElement('div');
    outerRoot.append(trigger, inner);
    const innerRoot = inner.attachShadow({ mode: 'open' });
    const container = document.createElement('div');
    innerRoot.append(container);
    document.body.append(outer);
    renderWithTheme(<Toaster />, undefined, { container });
    act(() => trigger.focus());
    let id = '';
    act(() => {
      id = toast.success({ title: 'Saved', duration: 0 });
    });
    act(() => innerRoot.querySelector<HTMLElement>('[aria-label="Dismiss"]')?.focus());
    act(() => toast.dismiss(id));
    expect(outerRoot.activeElement).toBe(trigger);
    outer.remove();
  });
});
