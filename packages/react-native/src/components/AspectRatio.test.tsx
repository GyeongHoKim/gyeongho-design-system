import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithTheme } from '../test-utils.js';
import { Text } from '../theme/primitives.js';
import { AspectRatio } from './AspectRatio.js';

describe('AspectRatio', () => {
  it('renders its children', () => {
    renderWithTheme(
      <AspectRatio>
        <Text>Framed content</Text>
      </AspectRatio>,
    );
    expect(screen.getByText('Framed content')).toBeInTheDocument();
  });

  it('keeps a square box by default', () => {
    renderWithTheme(<AspectRatio testID="box" />);
    expect(Number(getComputedStyle(screen.getByTestId('box')).aspectRatio)).toBe(1);
  });

  it('sizes the box to the given ratio', () => {
    renderWithTheme(
      <AspectRatio ratio={4 / 3} testID="box">
        <Text>4:3</Text>
      </AspectRatio>,
    );
    expect(Number(getComputedStyle(screen.getByTestId('box')).aspectRatio)).toBeCloseTo(4 / 3);
  });

  it('is exposed as a labelled region when an accessibility label is given', () => {
    renderWithTheme(<AspectRatio accessibilityLabel="Cover image" testID="labelled" />);
    expect(screen.getByTestId('labelled')).toHaveAttribute('aria-label', 'Cover image');
  });
});
