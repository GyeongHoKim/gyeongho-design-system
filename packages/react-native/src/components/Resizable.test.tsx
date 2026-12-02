import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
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

  it('names the handle for screen readers, with an override (GHD-106)', () => {
    renderWithTheme(
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel defaultSize={50}>
          <Text>A</Text>
        </ResizablePanel>
        <ResizableHandle testID="default" />
        <ResizablePanel defaultSize={25}>
          <Text>B</Text>
        </ResizablePanel>
        <ResizableHandle testID="custom" accessibilityLabel="Resize sidebar" />
        <ResizablePanel defaultSize={25}>
          <Text>C</Text>
        </ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByTestId('default')).toHaveAttribute('aria-label', 'Resize panels');
    expect(screen.getByTestId('custom')).toHaveAttribute('aria-label', 'Resize sidebar');
  });

  it('renders a grip when withHandle is set', () => {
    renderWithTheme(
      <ResizablePanelGroup direction="vertical" testID="group">
        <ResizablePanel>
          <Text>Top</Text>
        </ResizablePanel>
        <ResizableHandle withHandle testID="handle" />
        <ResizablePanel>
          <Text>Bottom</Text>
        </ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(screen.getByTestId('group')).toBeInTheDocument();
    expect(screen.getByTestId('handle')).toBeInTheDocument();
    expect(screen.getByText('Top')).toBeInTheDocument();
    expect(screen.getByText('Bottom')).toBeInTheDocument();
  });
});
