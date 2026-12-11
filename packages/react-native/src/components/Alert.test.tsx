import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Alert, type AlertVariant } from './Alert.js';

describe('Alert', () => {
  it('renders the title and body', () => {
    renderWithTheme(
      <Alert variant="success" title="Saved" testID="a">
        Your changes are saved.
      </Alert>,
    );
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('Your changes are saved.')).toBeInTheDocument();
  });

  it('exposes an alert role for the danger variant', () => {
    renderWithTheme(
      <Alert variant="danger" testID="a">
        Boom
      </Alert>,
    );
    expect(screen.getByTestId('a')).toHaveAttribute('role', 'alert');
  });

  it('calls onDismiss from the dismiss button', () => {
    const onDismiss = vi.fn();
    renderWithTheme(
      <Alert variant="info" onDismiss={onDismiss}>
        Note
      </Alert>,
    );
    fireEvent.click(screen.getByLabelText('Dismiss'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('names the dismiss button with dismissLabel', () => {
    const onDismiss = vi.fn();
    renderWithTheme(
      <Alert variant="info" onDismiss={onDismiss} dismissLabel="닫기">
        Note
      </Alert>,
    );
    expect(screen.queryByLabelText('Dismiss')).toBeNull();
    fireEvent.click(screen.getByLabelText('닫기'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it.each(['', ' \n '])('keeps the Dismiss name when dismissLabel is %j', (label) => {
    renderWithTheme(
      <Alert variant="info" onDismiss={() => {}} dismissLabel={label}>
        Note
      </Alert>,
    );
    expect(screen.getByLabelText('Dismiss')).toBeInTheDocument();
  });

  it.each<[AlertVariant, string]>([
    ['info', 'Info'],
    ['success', 'Success'],
    ['warning', 'Warning'],
    ['danger', 'Error'],
  ])('announces the %s variant as "%s" without a title', (variant, label) => {
    renderWithTheme(
      <Alert variant={variant} testID="a">
        Message
      </Alert>,
    );
    expect(within(screen.getByTestId('a')).getByLabelText(label)).toBeInTheDocument();
  });

  it('announces the variant alongside a title', () => {
    renderWithTheme(
      <Alert variant="danger" title="Upload failed" testID="a">
        Try again.
      </Alert>,
    );
    expect(within(screen.getByTestId('a')).getByLabelText('Error')).toBeInTheDocument();
  });

  it('lets callers localize the variant label', () => {
    renderWithTheme(
      <Alert variant="success" variantLabel="성공" testID="a">
        저장했어요.
      </Alert>,
    );
    const root = within(screen.getByTestId('a'));
    expect(root.getByLabelText('성공')).toBeInTheDocument();
    expect(root.queryByLabelText('Success')).toBeNull();
  });

  it('keeps the icon decorative when the variant label is empty', () => {
    renderWithTheme(
      <Alert variant="danger" title="Error" variantLabel="" testID="a">
        Boom
      </Alert>,
    );
    const root = screen.getByTestId('a');
    expect(within(root).queryByLabelText('Error')).toBeNull();
    for (const svg of root.querySelectorAll('svg')) {
      expect(svg).not.toHaveAttribute('data-accessible', 'true');
      expect(svg).toHaveAttribute('data-accessibility-elements-hidden', 'true');
    }
  });

  it('makes the labelled severity icon a native accessibility element', () => {
    renderWithTheme(
      <Alert variant="warning" testID="a">
        Disk almost full
      </Alert>,
    );
    const icon = within(screen.getByTestId('a')).getByRole('img', { name: 'Warning' });
    expect(icon).toHaveAttribute('data-accessible', 'true');
  });
});
