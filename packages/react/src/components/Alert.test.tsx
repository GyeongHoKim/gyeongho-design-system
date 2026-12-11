import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Alert, type AlertVariant } from './Alert.js';

describe('Alert', () => {
  it('renders the title and body with a status role', () => {
    render(
      <Alert variant="success" title="Saved">
        Your changes are saved.
      </Alert>,
    );
    const alert = screen.getByRole('status');
    expect(alert).toHaveTextContent('Saved');
    expect(alert).toHaveTextContent('Your changes are saved.');
  });

  it('uses the assertive alert role for the danger variant', () => {
    render(<Alert variant="danger">Something failed</Alert>);
    expect(screen.getByRole('alert')).toHaveTextContent('Something failed');
  });

  it('renders a dismiss button only when onDismiss is provided', () => {
    const { rerender } = render(<Alert variant="info">Note</Alert>);
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
    const onDismiss = vi.fn();
    rerender(
      <Alert variant="info" onDismiss={onDismiss}>
        Note
      </Alert>,
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
  });

  it('calls onDismiss when the dismiss button is clicked', async () => {
    const onDismiss = vi.fn();
    render(
      <Alert variant="warning" onDismiss={onDismiss}>
        Careful
      </Alert>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('names the dismiss button with dismissLabel', () => {
    render(
      <Alert variant="info" onDismiss={() => {}} dismissLabel="닫기">
        Note
      </Alert>,
    );
    expect(screen.getByRole('button', { name: '닫기' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
  });

  it.each(['', ' \n '])('keeps the Dismiss name when dismissLabel is %j', (label) => {
    render(
      <Alert variant="info" onDismiss={() => {}} dismissLabel={label}>
        Note
      </Alert>,
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
  });

  it.each<[AlertVariant, 'status' | 'alert', string]>([
    ['info', 'status', 'Info'],
    ['success', 'status', 'Success'],
    ['warning', 'status', 'Warning'],
    ['danger', 'alert', 'Error'],
  ])('announces the %s variant (%s role) as "%s" without a title', (variant, role, label) => {
    render(<Alert variant={variant}>Message</Alert>);
    const region = screen.getByRole(role);
    expect(within(region).getByRole('img', { name: label })).toBeInTheDocument();
  });

  it('announces the variant alongside a title', () => {
    render(
      <Alert variant="danger" title="Upload failed">
        Try again.
      </Alert>,
    );
    expect(within(screen.getByRole('alert')).getByRole('img', { name: 'Error' })).toBeVisible();
  });

  it('lets callers localize the variant label', () => {
    render(
      <Alert variant="success" variantLabel="성공">
        저장했어요.
      </Alert>,
    );
    const region = screen.getByRole('status');
    expect(within(region).getByRole('img', { name: '성공' })).toBeInTheDocument();
    expect(within(region).queryByRole('img', { name: 'Success' })).toBeNull();
  });

  it('keeps the icon decorative when the variant label is empty', () => {
    render(
      <Alert variant="danger" title="Error" variantLabel="">
        Boom
      </Alert>,
    );
    expect(within(screen.getByRole('alert')).queryByRole('img')).toBeNull();
  });
});
