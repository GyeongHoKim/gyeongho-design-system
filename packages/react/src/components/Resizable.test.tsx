import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from './Resizable.js';

function TwoPane() {
  return (
    <ResizablePanelGroup direction="horizontal">
      <ResizablePanel defaultSize={50}>Left</ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize={50}>Right</ResizablePanel>
    </ResizablePanelGroup>
  );
}

// jsdom has no PointerEvent, so a MouseEvent under the pointer event's name
// stands in. It carries the clientX the drag reads.
function pointer(target: Element | Window, type: string, clientX: number): void {
  fireEvent(target, new MouseEvent(type, { bubbles: true, clientX }));
}

/** A horizontal two-pane group that measures 200px wide, so 20px of drag is 10%. */
function renderMeasuredTwoPane() {
  const groupRef = createRef<HTMLDivElement>();
  const view = render(
    <ResizablePanelGroup ref={groupRef} direction="horizontal">
      <ResizablePanel defaultSize={50}>Left</ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize={50}>Right</ResizablePanel>
    </ResizablePanelGroup>,
  );
  Object.defineProperty(groupRef.current, 'clientWidth', { value: 200 });
  return { ...view, handle: within(view.container).getByRole('separator') };
}

describe('Resizable', () => {
  afterEach(() => {
    document.body.style.userSelect = '';
  });

  it('renders its panels', () => {
    render(<TwoPane />);
    expect(screen.getByText('Left')).toBeInTheDocument();
    expect(screen.getByText('Right')).toBeInTheDocument();
  });

  it('exposes the handle as an oriented separator with a value', () => {
    render(<TwoPane />);
    const handle = screen.getByRole('separator');
    expect(handle).toHaveAttribute('aria-orientation', 'vertical');
    expect(handle).toHaveAttribute('aria-valuenow', '50');
    expect(handle).toHaveAttribute('tabindex', '0');
  });

  it('resizes via the keyboard, keeping the pair total constant', async () => {
    const user = userEvent.setup();
    render(<TwoPane />);
    const handle = screen.getByRole('separator');
    handle.focus();
    await user.keyboard('{ArrowRight}');
    expect(handle).toHaveAttribute('aria-valuenow', '55');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(handle).toHaveAttribute('aria-valuenow', '45');
  });

  it('clamps to the panel min/max sizes', async () => {
    const user = userEvent.setup();
    render(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel defaultSize={50} maxSize={60}>
          Left
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize={50}>Right</ResizablePanel>
      </ResizablePanelGroup>,
    );
    const handle = screen.getByRole('separator');
    handle.focus();
    // 50 -> 55 -> capped at 60 (not 65).
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(handle).toHaveAttribute('aria-valuenow', '60');
  });

  it('orients the separator across the axis for a vertical group', () => {
    render(
      <ResizablePanelGroup direction="vertical">
        <ResizablePanel defaultSize={50}>Top</ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize={50}>Bottom</ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('names the handle from label (GHD-107)', () => {
    render(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel>Nav</ResizablePanel>
        <ResizableHandle label="Resize navigation" />
        <ResizablePanel>Editor</ResizablePanel>
      </ResizablePanelGroup>,
    );
    const handle = screen.getByRole('separator', { name: 'Resize navigation' });
    expect(handle).not.toHaveAttribute('label');
  });

  it('lets aria-label win over label, and leaves an unlabelled handle unnamed (GHD-107)', () => {
    render(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel>A</ResizablePanel>
        <ResizableHandle data-testid="both" label="From label" aria-label="From aria-label" />
        <ResizablePanel>B</ResizablePanel>
        <ResizableHandle data-testid="bare" />
        <ResizablePanel>C</ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByTestId('both')).toHaveAccessibleName('From aria-label');
    expect(screen.getByTestId('bare')).not.toHaveAttribute('aria-label');
  });

  it('falls back to label when a wrapper passes aria-label as undefined (GHD-107)', () => {
    render(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel>A</ResizablePanel>
        <ResizableHandle label="Resize sidebar" aria-label={undefined} />
        <ResizablePanel>B</ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByRole('separator')).toHaveAccessibleName('Resize sidebar');
  });

  describe('dragging a handle', () => {
    it('moves the split with the pointer and stops when the pointer is released', () => {
      const { handle } = renderMeasuredTwoPane();
      pointer(handle, 'pointerdown', 100);
      pointer(window, 'pointermove', 120);
      expect(handle).toHaveAttribute('aria-valuenow', '60');
      pointer(window, 'pointerup', 120);
      pointer(window, 'pointermove', 160);
      expect(handle).toHaveAttribute('aria-valuenow', '60');
    });

    it('turns off text selection for the drag and then puts back what the page had', () => {
      document.body.style.userSelect = 'text';
      const { handle } = renderMeasuredTwoPane();
      pointer(handle, 'pointerdown', 100);
      expect(document.body.style.userSelect).toBe('none');
      pointer(window, 'pointerup', 100);
      expect(document.body.style.userSelect).toBe('text');
    });

    it('still puts back the page text selection when a second pointer starts a drag', () => {
      document.body.style.userSelect = 'text';
      const { handle } = renderMeasuredTwoPane();
      pointer(handle, 'pointerdown', 100);
      pointer(handle, 'pointerdown', 100);
      pointer(window, 'pointerup', 100);
      expect(document.body.style.userSelect).toBe('text');
    });

    it('puts back the page text selection after drags in two groups overlap', () => {
      document.body.style.userSelect = 'text';
      const first = renderMeasuredTwoPane();
      const second = renderMeasuredTwoPane();
      pointer(first.handle, 'pointerdown', 100);
      pointer(second.handle, 'pointerdown', 100);
      pointer(window, 'pointerup', 100);
      expect(document.body.style.userSelect).toBe('text');
    });

    it('ends the drag when the browser cancels the pointer', () => {
      document.body.style.userSelect = 'text';
      const { handle } = renderMeasuredTwoPane();
      pointer(handle, 'pointerdown', 100);
      pointer(window, 'pointercancel', 100);
      expect(document.body.style.userSelect).toBe('text');
      pointer(window, 'pointermove', 140);
      expect(handle).toHaveAttribute('aria-valuenow', '50');
    });

    it('ends the drag when the group unmounts in the middle of it', () => {
      document.body.style.userSelect = 'text';
      const { handle, unmount } = renderMeasuredTwoPane();
      pointer(handle, 'pointerdown', 100);
      unmount();
      expect(document.body.style.userSelect).toBe('text');

      // A drag still listening would put 'text' back over the page's newer value.
      document.body.style.userSelect = 'auto';
      pointer(window, 'pointerup', 100);
      expect(document.body.style.userSelect).toBe('auto');
    });
  });
});
