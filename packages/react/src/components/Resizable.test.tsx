import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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

describe('Resizable', () => {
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
});
