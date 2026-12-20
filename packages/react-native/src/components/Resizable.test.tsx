import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fireAccessibilityAction } from '../test/native-a11y.js';
import { cssColor, fireLayout, lightTheme, renderWithTheme } from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from './Resizable.js';

// Surface the native-only accessibility props, which react-native-web drops (GHD-87).
vi.mock('../theme/primitives.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../theme/primitives.js')>()),
  Box: (await import('../test/native-a11y.js')).NativeA11yBox,
}));

describe('Resizable', () => {
  it('renders its panels', () => {
    renderWithTheme(
      <ResizablePanelGroup direction="horizontal" testID="group">
        <ResizablePanel defaultSize={50}>
          <Text>Left panel</Text>
        </ResizablePanel>
        <ResizableHandle testID="handle" />
        <ResizablePanel defaultSize={50}>
          <Text>Right panel</Text>
        </ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByTestId('group')).toBeInTheDocument();
    expect(screen.getByText('Left panel')).toBeInTheDocument();
    expect(screen.getByText('Right panel')).toBeInTheDocument();
  });

  it('renders a draggable handle exposing its resize value', () => {
    renderWithTheme(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel defaultSize={40}>
          <Text>A</Text>
        </ResizablePanel>
        <ResizableHandle testID="handle" />
        <ResizablePanel defaultSize={60}>
          <Text>B</Text>
        </ResizablePanel>
      </ResizablePanelGroup>,
    );
    const handle = screen.getByTestId('handle');
    expect(handle).toBeInTheDocument();
    expect(handle).toHaveAttribute('aria-valuenow', '40');
  });

  // iOS only focuses a View when `accessible` is true; without it VoiceOver
  // never reaches the handle's adjust actions (GHD-87).
  it('makes the handle an accessible element', () => {
    renderWithTheme(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel defaultSize={40}>
          <Text>A</Text>
        </ResizablePanel>
        <ResizableHandle testID="handle" />
        <ResizablePanel defaultSize={60}>
          <Text>B</Text>
        </ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByTestId('handle')).toHaveAttribute('data-accessible', 'true');
  });

  it('names the handle from label; accessibilityLabel wins when both are set (GHD-107)', () => {
    renderWithTheme(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel>
          <Text>A</Text>
        </ResizablePanel>
        <ResizableHandle testID="label" label="Resize sidebar" />
        <ResizablePanel>
          <Text>B</Text>
        </ResizablePanel>
        <ResizableHandle testID="alias" accessibilityLabel="Resize list" />
        <ResizablePanel>
          <Text>C</Text>
        </ResizablePanel>
        <ResizableHandle testID="both" label="From label" accessibilityLabel="From alias" />
        <ResizablePanel>
          <Text>D</Text>
        </ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByTestId('label')).toHaveAttribute('aria-label', 'Resize sidebar');
    expect(screen.getByTestId('alias')).toHaveAttribute('aria-label', 'Resize list');
    expect(screen.getByTestId('both')).toHaveAttribute('aria-label', 'From alias');
  });

  it('does not invent an English name for an unlabelled handle (GHD-107)', () => {
    renderWithTheme(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel>
          <Text>A</Text>
        </ResizablePanel>
        <ResizableHandle testID="bare" />
        <ResizablePanel>
          <Text>B</Text>
        </ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByTestId('bare')).not.toHaveAttribute('aria-label');
  });

  describe('grip', () => {
    const gripColor = cssColor(lightTheme.colors.resizableGripDefault);
    const hasGrip = (handle: HTMLElement) =>
      Array.from(handle.querySelectorAll('*')).some(
        (element) => getComputedStyle(element).backgroundColor === gripColor,
      );

    it.each([
      { withHandle: true, shown: true },
      { withHandle: false, shown: false },
    ])('is shown: $shown with withHandle: $withHandle', ({ withHandle, shown }) => {
      renderWithTheme(
        <ResizablePanelGroup direction="vertical">
          <ResizablePanel>
            <Text>Top</Text>
          </ResizablePanel>
          <ResizableHandle withHandle={withHandle} testID="handle" />
          <ResizablePanel>
            <Text>Bottom</Text>
          </ResizablePanel>
        </ResizablePanelGroup>,
      );
      expect(hasGrip(screen.getByTestId('handle'))).toBe(shown);
    });
  });
});

describe('Resizable resizing', () => {
  const GROUP_WIDTH = 400;

  const renderGroup = () => {
    renderWithTheme(
      <ResizablePanelGroup direction="horizontal" testID="group">
        <ResizablePanel defaultSize={40}>
          <Text>A</Text>
        </ResizablePanel>
        <ResizableHandle testID="handle" label="Resize A" />
        <ResizablePanel defaultSize={60}>
          <Text>B</Text>
        </ResizablePanel>
      </ResizablePanelGroup>,
    );
    fireLayout('group', { width: GROUP_WIDTH, height: 200 });
    return screen.getByRole('slider', { name: 'Resize A' });
  };

  const drag = (handle: HTMLElement, ...moves: number[]) => {
    fireEvent.mouseDown(handle, { button: 0, clientX: 0 });
    for (const clientX of moves) {
      fireEvent.mouseMove(handle, { button: 0, buttons: 1, clientX });
    }
    fireEvent.mouseUp(handle, { button: 0, clientX: moves.at(-1) ?? 0 });
  };

  it('moves the split by the dragged share of the group', () => {
    const handle = renderGroup();
    drag(handle, 40);
    expect(handle).toHaveAttribute('aria-valuenow', '50');
  });

  it.each([
    { dx: GROUP_WIDTH, expected: '90' },
    { dx: -GROUP_WIDTH, expected: '10' },
  ])('stops at the panel bounds (dx $dx)', ({ dx, expected }) => {
    const handle = renderGroup();
    drag(handle, dx);
    expect(handle).toHaveAttribute('aria-valuenow', expected);
  });

  // Every move re-renders the group, so a handle that rebuilt its PanResponder
  // would lose the gesture's running dx and stop following the finger.
  it('follows a drag made of several moves', () => {
    const handle = renderGroup();
    drag(handle, 20, 40);
    expect(handle).toHaveAttribute('aria-valuenow', '50');
  });

  it('starts the next drag where the last one left the split', () => {
    const handle = renderGroup();
    drag(handle, 40);
    drag(handle, 40);
    expect(handle).toHaveAttribute('aria-valuenow', '60');
  });

  it('steps by 5 on the increment and decrement actions', () => {
    const handle = renderGroup();
    fireAccessibilityAction('handle', 'increment');
    expect(handle).toHaveAttribute('aria-valuenow', '45');
    fireAccessibilityAction('handle', 'decrement');
    fireAccessibilityAction('handle', 'decrement');
    expect(handle).toHaveAttribute('aria-valuenow', '35');
  });
});
