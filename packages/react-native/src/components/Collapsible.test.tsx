import { act, fireEvent, screen } from '@testing-library/react';
import { AccessibilityInfo } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { darkTheme, fireLayoutAll, renderWithTheme } from '../test-utils.js';
import { Collapsible } from './Collapsible.js';

const trigger = () => screen.getByRole('button', { name: 'Details' });

describe('Collapsible', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is collapsed by default', () => {
    renderWithTheme(<Collapsible label="Details">Hidden body</Collapsible>);
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.queryByText('Hidden body')).toBeNull();
  });

  it('expands on press', () => {
    renderWithTheme(<Collapsible label="Details">Hidden body</Collapsible>);
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getByText('Hidden body')).toBeInTheDocument();
  });

  it('reports open state via onOpenChange', () => {
    const onOpenChange = vi.fn();
    renderWithTheme(
      <Collapsible label="Details" onOpenChange={onOpenChange}>
        Hidden body
      </Collapsible>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('does not toggle when disabled', () => {
    const onOpenChange = vi.fn();
    renderWithTheme(
      <Collapsible label="Details" disabled onOpenChange={onOpenChange}>
        Hidden body
      </Collapsible>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('starts open with defaultOpen (dark theme)', () => {
    renderWithTheme(
      <Collapsible label="Details" defaultOpen>
        Hidden body
      </Collapsible>,
      darkTheme,
    );
    expect(screen.getByText('Hidden body')).toBeInTheDocument();
  });

  it('reports the open state through aria-expanded', () => {
    renderWithTheme(<Collapsible label="Details">Hidden body</Collapsible>);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes on a second press', () => {
    const onOpenChange = vi.fn();
    renderWithTheme(
      <Collapsible label="Details" onOpenChange={onOpenChange}>
        Hidden body
      </Collapsible>,
    );
    fireEvent.click(trigger());
    fireEvent.click(trigger());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Hidden body')).toBeNull();
  });

  it('stays closed under a controlled open={false} until the parent opens it', () => {
    const onOpenChange = vi.fn();
    const { rerender } = renderWithTheme(
      <Collapsible label="Details" open={false} onOpenChange={onOpenChange}>
        Hidden body
      </Collapsible>,
    );
    fireEvent.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Hidden body')).toBeNull();
    rerender(
      <Collapsible label="Details" open onOpenChange={onOpenChange}>
        Hidden body
      </Collapsible>,
    );
    expect(screen.getByText('Hidden body')).toBeInTheDocument();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens straight to the measured content height when motion is reduced', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    renderWithTheme(
      <Collapsible label="Details" testID="details">
        Hidden body
      </Collapsible>,
    );
    fireEvent.click(trigger());
    fireLayoutAll(screen.getByTestId('details'), { width: 300, height: 120 });
    await act(async () => {});
    const region = screen.getByText('Hidden body').closest<HTMLElement>('[style*="height"]');
    expect(region?.style.height).toBe('120px');
  });
});
