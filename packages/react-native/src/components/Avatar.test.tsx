import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Avatar, initialsFrom } from './Avatar.js';

// Surface the native-only accessibility props, which react-native-web drops (GHD-87).
vi.mock('../theme/primitives.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../theme/primitives.js')>()),
  Box: (await import('../test/native-a11y.js')).NativeA11yBox,
}));

describe('initialsFrom', () => {
  it('takes the first and last word initials', () => {
    expect(initialsFrom('Ada Lovelace')).toBe('AL');
  });
  it('uses a single initial for one word', () => {
    expect(initialsFrom('Grace')).toBe('G');
  });
  it('returns empty for blank input', () => {
    expect(initialsFrom('   ')).toBe('');
  });
});

describe('Avatar', () => {
  it('renders initials when no src is given', () => {
    renderWithTheme(<Avatar name="Ada Lovelace" testID="a" />);
    expect(screen.getByText('AL')).toBeInTheDocument();
  });

  it('applies the name as an accessibility label', () => {
    renderWithTheme(<Avatar name="Ada Lovelace" testID="labelled" />);
    expect(screen.getByTestId('labelled')).toHaveAttribute('aria-label', 'Ada Lovelace');
  });

  // iOS only reads a View's role and label when `accessible` is true (GHD-87).
  it('makes a named avatar one accessible image', () => {
    renderWithTheme(<Avatar name="Ada Lovelace" testID="labelled" />);
    const avatar = screen.getByTestId('labelled');
    expect(avatar).toHaveAttribute('data-accessible', 'true');
    expect(avatar).toHaveAttribute('role', 'img');
    expect(avatar).toHaveAttribute('aria-label', 'Ada Lovelace');
    expect(avatar).not.toHaveAttribute('aria-hidden');
  });

  it('hides its initials on web when alt is empty (decorative)', () => {
    renderWithTheme(<Avatar name="Ada Lovelace" alt="" testID="decorative" />);
    const avatar = screen.getByTestId('decorative');
    expect(avatar).toHaveAttribute('aria-hidden', 'true');
    expect(avatar).not.toHaveAttribute('role', 'img');
  });

  it('hides an anonymous avatar from assistive tech, as the React Avatar does', () => {
    renderWithTheme(<Avatar testID="anon" />);
    const avatar = screen.getByTestId('anon');
    expect(avatar).not.toHaveAttribute('data-accessible', 'true');
    expect(avatar).toHaveAttribute('data-accessibility-elements-hidden', 'true');
    expect(avatar).toHaveAttribute('data-important-for-accessibility', 'no-hide-descendants');
    // react-native-web drops the native-only props; `aria-hidden` hides it on web.
    expect(avatar).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders every size without error', () => {
    renderWithTheme(
      <>
        <Avatar name="A" size="sm" testID="sm" />
        <Avatar name="B" size="md" testID="md" />
        <Avatar name="C" size="lg" testID="lg" />
      </>,
    );
    for (const id of ['sm', 'md', 'lg']) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }
  });
});
