import { tokens } from '@ghds/tokens';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Activity, type ReactNode, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../test/matchMedia.js';
import { Toast, Toaster, toast } from './Toast.js';

// `showEditor(true)` mounts MaybeEditor and MaybeNotifier, so a test can move
// the focus or raise a toast in the same commit that removes one.
let editorShown = false;
const editorListeners = new Set<() => void>();
function showEditor(shown: boolean) {
  editorShown = shown;
  for (const listener of editorListeners) listener();
}
// A toast action that replaces itself with text once pressed.
function UndoAction() {
  const [done, setDone] = useState(false);
  return done ? (
    <span>Restored</span>
  ) : (
    <button type="button" onClick={() => setDone(true)}>
      Undo
    </button>
  );
}

// Like UndoAction, and raises a notification as it turns into text.
function NotifyingUndo() {
  const [done, setDone] = useState(false);
  return done ? (
    <span>Restored</span>
  ) : (
    <button
      type="button"
      onClick={() => {
        setDone(true);
        track(toast.info('Item restored', { duration: 0 }));
      }}
    >
      Undo
    </button>
  );
}

// NotifyingUndo, rendered through a portal outside the toast.
function PortalUndo() {
  return createPortal(<NotifyingUndo />, document.body);
}

// An action that takes the focus when it mounts.
function AutoFocusAction() {
  return (
    // biome-ignore lint/a11y/noAutofocus: the test needs a toast action that takes the focus.
    <button type="button" autoFocus>
      Review
    </button>
  );
}

// An inline editor that removes itself when it loses the focus.
function InlineEditor() {
  const [open, setOpen] = useState(true);
  return open ? <input aria-label="Inline" onBlur={() => setOpen(false)} /> : null;
}

// A toast action that keeps its focus events to itself.
function QuietAction() {
  return (
    <button type="button" onFocus={(event) => event.stopPropagation()}>
      Retry
    </button>
  );
}

// A web component action: its button sits in an open shadow root.
class ShadowAction extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) {
      const button = document.createElement('button');
      button.textContent = 'Open';
      this.attachShadow({ mode: 'open' }).append(button);
    }
  }
}
if (!customElements.get('test-shadow-action')) {
  customElements.define('test-shadow-action', ShadowAction);
}

// Raises a toast from a layout effect when it mounts.
function NotifyOnMount() {
  useLayoutEffect(() => {
    track(toast.info('Next', { duration: 0 }));
  }, []);
  return null;
}

function MaybeNotifier() {
  const shown = useSyncExternalStore(
    (listener) => {
      editorListeners.add(listener);
      return () => editorListeners.delete(listener);
    },
    () => editorShown,
  );
  return shown ? <NotifyOnMount /> : null;
}

function MaybeEditor() {
  const shown = useSyncExternalStore(
    (listener) => {
      editorListeners.add(listener);
      return () => editorListeners.delete(listener);
    },
    () => editorShown,
  );
  // biome-ignore lint/a11y/noAutofocus: the test needs the focus to move during a commit.
  return shown ? <input aria-label="Editor" autoFocus /> : null;
}

// The toast store is module-level and outlives each render, so every test
// records the ids it raises and they are dismissed afterwards.
const raised: string[] = [];
function track(id: string) {
  raised.push(id);
  return id;
}

// Shadow hosts sit outside the render container, so RTL's cleanup misses them.
const shadowHosts: HTMLElement[] = [];
function mountShadowButton() {
  const host = document.createElement('div');
  const inner = document.createElement('button');
  host.attachShadow({ mode: 'open' }).append(inner);
  document.body.append(host);
  shadowHosts.push(host);
  return { host, inner };
}

afterEach(() => {
  act(() => {
    for (const id of raised.splice(0)) toast.dismiss(id);
    showEditor(false);
  });
  for (const host of shadowHosts.splice(0)) host.remove();
  vi.unstubAllGlobals();
});

describe('Toast (presentational)', () => {
  it('renders a status card with title, message and dismiss', () => {
    render(
      <Toast variant="success" title="Saved" onDismiss={() => {}}>
        Your changes are saved.
      </Toast>,
    );
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('Your changes are saved.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
  });

  it('uses role=alert for the danger variant', () => {
    render(<Toast variant="danger">Something failed</Toast>);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('fills its container up to comp.toast.maxWidth, as gh-toast and the native Toast do', () => {
    render(<Toast>Short</Toast>);
    expect(screen.getByRole('status')).toHaveStyle({
      width: '100%',
      maxWidth: tokens.comp.toast.maxWidth,
    });
  });
});

describe('toast() + Toaster', () => {
  it('renders a toast enqueued via the imperative API', () => {
    render(<Toaster />);
    act(() => {
      track(toast.success('Profile updated', { title: 'Done' }));
    });
    expect(screen.getByText('Profile updated')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('maps toast.error to the danger (alert) variant', () => {
    render(<Toaster />);
    act(() => {
      track(toast.error('Upload failed'));
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Upload failed');
  });

  it('dismisses a toast by id', async () => {
    render(<Toaster />);
    let id = '';
    act(() => {
      id = track(toast('Temporary', { duration: 0 }));
    });
    expect(screen.getByText('Temporary')).toBeInTheDocument();
    act(() => {
      toast.dismiss(id);
    });
    expect(screen.queryByText('Temporary')).toBeNull();
  });

  it('auto-dismisses a toast after its duration elapses', () => {
    vi.useFakeTimers();
    try {
      render(<Toaster />);
      act(() => {
        track(toast('Temporary', { duration: 1000 }));
      });
      expect(screen.getByText('Temporary')).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(999);
      });
      expect(screen.getByText('Temporary')).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.queryByText('Temporary')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not auto-dismiss a toast with duration 0', () => {
    vi.useFakeTimers();
    try {
      render(<Toaster />);
      act(() => {
        track(toast('Sticky', { duration: 0 }));
      });
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(screen.getByText('Sticky')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('dismisses a toast from its close button', async () => {
    render(<Toaster />);
    act(() => {
      track(toast('Closable', { duration: 0 }));
    });
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Closable')).toBeNull();
  });

  describe('enter motion', () => {
    // The element that fades in: the closest one around the toast with an opacity.
    function enterLayer(text: string) {
      return screen.getByText(text).closest<HTMLElement>('[style*="opacity"]');
    }
    const { duration, easing } = tokens.sys.animation;

    it('fades and slides a toast in with the sys.animation tokens', () => {
      render(<Toaster />);
      act(() => {
        track(toast('Hello', { duration: 0 }));
      });
      const layer = enterLayer('Hello');
      expect(layer?.style.opacity).toBe('1');
      expect(layer?.style.transform).toBe('translateY(0)');
      expect(layer?.style.transition).toBe(
        `opacity ${duration.normal} ${easing.enter}, transform ${duration.normal} ${easing.enter}`,
      );
    });

    it('shows a toast without a transition under reduced motion', () => {
      stubMatchMedia(true);
      render(<Toaster />);
      act(() => {
        track(toast('Hello', { duration: 0 }));
      });
      const layer = enterLayer('Hello');
      expect(layer?.style.opacity).toBe('1');
      expect(layer?.style.transition).toBe('');
    });

    it('drops the transition when the user turns on reduced motion', () => {
      const media = stubMatchMedia(false);
      render(<Toaster />);
      act(() => {
        track(toast('Hello', { duration: 0 }));
      });
      expect(enterLayer('Hello')?.style.transition).not.toBe('');
      act(() => media.set(true));
      expect(enterLayer('Hello')?.style.transition).toBe('');
    });
  });

  it('renders nothing on the server without a warning', async () => {
    const { renderToString } = await import('react-dom/server');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { value: undefined, configurable: true });
    try {
      expect(renderToString(<Toaster />)).toBe('');
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'document', descriptor);
    }
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

// Dismissing the toast that holds the focus removes the focused element, so the
// Toaster sends the focus back to the page instead of letting it drop to `body`.
describe('Toaster focus return (GHD-126)', () => {
  describe('when the focused toast is dismissed', () => {
    it('leaves the focus where it was when a toast appears', () => {
      const { save } = setupWith('Saved', toast.success);
      expect(save).toHaveFocus();
    });

    it('returns the focus to the page when the focused toast is dismissed', async () => {
      const user = userEvent.setup();
      const { save } = setupWith('Saved', toast.success);
      await user.tab();
      expect(screen.getByRole('button', { name: 'Dismiss' })).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(screen.queryByText('Saved')).toBeNull();
      expect(save).toHaveFocus();
    });

    it('returns the focus to the page when the focused toast goes away by itself', async () => {
      const user = userEvent.setup();
      const { save, id } = setupWith('Saved', toast.success);
      await user.tab();
      act(() => toast.dismiss(id));
      expect(save).toHaveFocus();
    });

    it('leaves the focus alone when another toast goes away', () => {
      const { save } = setupWith('Saved', toast.success);
      let other = '';
      act(() => {
        other = track(toast.info('Other', { duration: 0 }));
      });
      act(() => save.focus());
      act(() => toast.dismiss(other));
      expect(save).toHaveFocus();
    });

    // Clicking a part of the page that takes no focus blurs the button with no
    // related target, as a removal does; the toast is still there.
    it('does not move the focus later after the user left the toast', () => {
      const { save } = setupWith('Saved', toast.success);
      const dismiss = screen.getByRole('button', { name: 'Dismiss' });
      act(() => dismiss.focus());
      act(() => dismiss.blur());
      act(() => {
        track(toast.info('Another', { duration: 0 }));
      });
      expect(save).not.toHaveFocus();
      expect(document.body).toHaveFocus();
    });

    it('returns the focus to a control inside a shadow root', () => {
      const { host, inner } = mountShadowButton();
      render(<Toaster />);
      act(() => inner.focus());
      let id = '';
      act(() => {
        id = track(toast.success('Saved', { duration: 0 }));
      });
      act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
      act(() => toast.dismiss(id));
      expect(host.shadowRoot?.activeElement).toBe(inner);
    });

    it('returns the focus to a focusable SVG element', () => {
      render(
        <>
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the test needs a focusable SVG element. */}
          <svg tabIndex={0} aria-label="Chart" role="img" />
          <Toaster />
        </>,
      );
      const svg = screen.getByRole('img', { name: 'Chart' });
      act(() => svg.focus());
      let id = '';
      act(() => {
        id = track(toast.success('Saved', { duration: 0 }));
      });
      act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
      act(() => toast.dismiss(id));
      expect(svg).toHaveFocus();
    });

    it('does not move the focus when an action inside a toast that stays goes away', async () => {
      const user = userEvent.setup();
      render(
        <>
          <button type="button">Save</button>
          <Toaster />
        </>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      act(() => {
        track(toast(<UndoAction />, { duration: 0 }));
      });
      await user.tab();
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(screen.getByText('Restored')).toBeInTheDocument();
      act(() => {
        track(toast.info('Another', { duration: 0 }));
      });
      expect(save).not.toHaveFocus();
    });

    it('does not move the focus when a toast is dismissed after its focused action went away', async () => {
      const user = userEvent.setup();
      render(
        <>
          <button type="button">Save</button>
          <Toaster />
        </>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      let id = '';
      act(() => {
        id = track(toast(<UndoAction />, { duration: 0 }));
      });
      await user.tab();
      await user.keyboard('{Enter}');
      act(() => toast.dismiss(id));
      expect(save).not.toHaveFocus();
    });

    it('returns the focus from an action that stops its focus events', async () => {
      const user = userEvent.setup();
      render(
        <>
          <button type="button">Save</button>
          <Toaster />
        </>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      let id = '';
      act(() => {
        id = track(toast(<QuietAction />, { duration: 0 }));
      });
      await user.tab();
      expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
      act(() => toast.dismiss(id));
      expect(save).toHaveFocus();
    });

    it('returns the focus from a web component action in a toast', () => {
      const { save, id } = setupWith(<test-shadow-action />);
      const action = document.querySelector('test-shadow-action');
      act(() => action?.shadowRoot?.querySelector('button')?.focus());
      act(() => toast.dismiss(id));
      expect(save).toHaveFocus();
    });

    it('leaves the focus alone when the button is blurred as its toast is dismissed', () => {
      const { save, id } = setupWith('Saved');
      const dismiss = screen.getByRole('button', { name: 'Dismiss' });
      act(() => dismiss.focus());
      act(() => {
        toast.dismiss(id);
        dismiss.blur();
      });
      expect(save).not.toHaveFocus();
    });

    it('returns the focus when a blur handler dismisses the toast the focus moves into', async () => {
      const user = userEvent.setup();
      let id = '';
      render(
        <>
          <button type="button" onBlur={() => toast.dismiss(id)}>
            Save
          </button>
          <Toaster />
        </>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      act(() => {
        id = track(toast.success('Saved', { duration: 0 }));
      });
      await user.tab();
      expect(screen.queryByText('Saved')).toBeNull();
      expect(save).toHaveFocus();
    });
  });

  describe('when toasts change in the same commit', () => {
    it('forgets the removed toast when the focus moved elsewhere in the same commit', () => {
      render(
        <>
          <button type="button">Save</button>
          <MaybeEditor />
          <Toaster />
        </>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      let id = '';
      act(() => {
        id = track(toast.success('Saved', { duration: 0 }));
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
        track(toast.info('Another', { duration: 0 }));
      });
      expect(save).not.toHaveFocus();
    });

    it('returns the focus when a layout effect raises a toast as the focused one goes', () => {
      render(
        <>
          <button type="button">Save</button>
          <MaybeNotifier />
          <Toaster />
        </>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      let id = '';
      act(() => {
        id = track(toast.success('Saved', { duration: 0 }));
      });
      act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
      act(() => {
        toast.dismiss(id);
        showEditor(true);
      });
      expect(screen.getByText('Next')).toBeInTheDocument();
      expect(save).toHaveFocus();
    });

    it('keeps the place to return to when the focus moves to another toast in the same commit', () => {
      const { save, id } = setupWith('Saved');
      act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
      let second = '';
      act(() => {
        toast.dismiss(id);
        second = track(toast(<AutoFocusAction />, { duration: 0 }));
      });
      expect(screen.getByRole('button', { name: 'Review' })).toHaveFocus();
      act(() => toast.dismiss(second));
      expect(save).toHaveFocus();
    });
  });

  describe('when an Activity hides the toasts', () => {
    it('does not move the focus after an Activity hides and shows the toasts', () => {
      const ui = (mode: 'hidden' | 'visible') => (
        <>
          <button type="button">Save</button>
          <Activity mode={mode}>
            <Toaster />
          </Activity>
        </>
      );
      const { rerender } = render(ui('visible'));
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      act(() => {
        track(toast.success('Saved', { duration: 0 }));
      });
      act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
      rerender(ui('hidden'));
      act(() => (document.activeElement as HTMLElement).blur());
      rerender(ui('visible'));
      act(() => {
        track(toast.info('Another', { duration: 0 }));
      });
      expect(save).not.toHaveFocus();
    });

    it('does not move the focus when a toast expires while an Activity hides it', () => {
      const ui = (mode: 'hidden' | 'visible') => (
        <>
          <button type="button">Save</button>
          <Activity mode={mode}>
            <Toaster />
          </Activity>
        </>
      );
      const { rerender } = render(ui('visible'));
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      let id = '';
      act(() => {
        id = track(toast.success('Saved', { duration: 0 }));
      });
      act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
      rerender(ui('hidden'));
      act(() => (document.activeElement as HTMLElement).blur());
      act(() => toast.dismiss(id));
      rerender(ui('visible'));
      expect(save).not.toHaveFocus();
    });
  });

  describe('on first mount', () => {
    it('returns the focus when an action took it as the Toaster mounted', () => {
      render(<button type="button">Save</button>);
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      let id = '';
      act(() => {
        id = track(toast(<AutoFocusAction />, { duration: 0 }));
      });
      render(<Toaster />);
      expect(screen.getByRole('button', { name: 'Review' })).toHaveFocus();
      act(() => toast.dismiss(id));
      expect(save).toHaveFocus();
    });

    it('returns the focus to a shadow root control an action took it from as the Toaster mounted', () => {
      const { host, inner } = mountShadowButton();
      act(() => inner.focus());
      let id = '';
      act(() => {
        id = track(toast(<AutoFocusAction />, { duration: 0 }));
      });
      render(<Toaster />);
      expect(screen.getByRole('button', { name: 'Review' })).toHaveFocus();
      act(() => toast.dismiss(id));
      expect(host.shadowRoot?.activeElement).toBe(inner);
    });

    it('returns the focus after two queued actions took it as the Toaster mounted', () => {
      render(<button type="button">Save</button>);
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      let first = '';
      let second = '';
      act(() => {
        first = track(toast(<AutoFocusAction />, { duration: 0 }));
        second = track(toast(<AutoFocusAction />, { duration: 0 }));
      });
      render(<Toaster />);
      act(() => {
        toast.dismiss(first);
        toast.dismiss(second);
      });
      expect(save).toHaveFocus();
    });
  });

  describe('tracking where the focus came from', () => {
    it('finds the toast from its row, not from markup in the message', async () => {
      const user = userEvent.setup();
      render(
        <>
          <button type="button">Save</button>
          <Toaster />
        </>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      act(() => save.focus());
      act(() => {
        track(
          toast(
            <span data-toast-id="nested">
              <NotifyingUndo />
            </span>,
            { duration: 0 },
          ),
        );
      });
      await user.tab();
      await user.keyboard('{Enter}');
      expect(screen.getByText('Item restored')).toBeInTheDocument();
      expect(save).not.toHaveFocus();
    });

    it('does not move the focus when a toast expires after its action lost the focus', async () => {
      const user = userEvent.setup();
      const { save, id } = setupWith(<UndoAction />);
      await user.tab();
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
      act(() => {
        track(toast.info('Another', { duration: 0 }));
      });
      await user.keyboard('{Enter}');
      act(() => toast.dismiss(id));
      expect(save).not.toHaveFocus();
    });

    it('does not move the focus when a portalled action in a toast goes away', () => {
      const { save } = setupWith(<PortalUndo />);
      const undo = screen.getByRole('button', { name: 'Undo' });
      act(() => undo.focus());
      fireEvent.click(undo);
      expect(screen.getByText('Item restored')).toBeInTheDocument();
      expect(save).not.toHaveFocus();
    });

    it('takes a page control the focus passes through during a handoff as the new origin', () => {
      render(
        <>
          <button type="button">Save</button>
          <MaybeEditor />
          <Toaster />
        </>,
      );
      act(() => screen.getByRole('button', { name: 'Save' }).focus());
      let id = '';
      act(() => {
        id = track(toast.success('Saved', { duration: 0 }));
      });
      act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
      let second = '';
      act(() => {
        toast.dismiss(id);
        showEditor(true);
        second = track(toast(<AutoFocusAction />, { duration: 0 }));
      });
      expect(screen.getByRole('button', { name: 'Review' })).toHaveFocus();
      act(() => toast.dismiss(second));
      expect(screen.getByRole('textbox', { name: 'Editor' })).toHaveFocus();
    });

    it('does not return the focus to an earlier control after the origin removed itself', () => {
      const { save, id } = setupWith('Saved');
      render(<InlineEditor />);
      const dismiss = screen.getByRole('button', { name: 'Dismiss' });
      act(() => dismiss.focus());
      act(() => screen.getByRole('textbox', { name: 'Inline' }).focus());
      act(() => dismiss.focus());
      expect(screen.queryByRole('textbox', { name: 'Inline' })).toBeNull();
      act(() => toast.dismiss(id));
      expect(save).not.toHaveFocus();
    });
  });
});

function setupWith(message: ReactNode, raise: typeof toast.success = toast) {
  render(
    <>
      <button type="button">Save</button>
      <Toaster />
    </>,
  );
  const save = screen.getByRole('button', { name: 'Save' });
  act(() => save.focus());
  let id = '';
  act(() => {
    id = track(raise(message, { duration: 0 }));
  });
  return { save, id };
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'test-shadow-action': Record<string, never>;
    }
  }
}
