import { lightTokens } from '@ghds/tokens/rn';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { darkTheme, renderWithTheme } from '../test-utils.js';
import { Button } from './Button.js';
import { ButtonGroup } from './ButtonGroup.js';

describe('ButtonGroup', () => {
  it('renders its member buttons', () => {
    renderWithTheme(
      <ButtonGroup accessibilityLabel="Actions" testID="grp">
        <Button label="Save" />
        <Button label="Cancel" variant="danger" />
      </ButtonGroup>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('is exposed as a labelled toolbar', () => {
    renderWithTheme(
      <ButtonGroup accessibilityLabel="Actions" testID="grp">
        <Button label="Save" />
      </ButtonGroup>,
    );
    expect(screen.getByTestId('grp')).toHaveAttribute('aria-label', 'Actions');
  });

  it.each(['row', 'column'] as const)('lays its buttons out in a %s', (orientation) => {
    renderWithTheme(
      <ButtonGroup orientation={orientation} testID="grp">
        <Button label="One" />
        <Button label="Two" />
      </ButtonGroup>,
      darkTheme,
    );
    expect(getComputedStyle(screen.getByTestId('grp')).flexDirection).toBe(orientation);
  });

  it('spaces its buttons by comp.buttonGroup.gap', () => {
    renderWithTheme(
      <ButtonGroup accessibilityLabel="Actions">
        <Button label="Save" />
      </ButtonGroup>,
    );
    expect(getComputedStyle(screen.getByRole('toolbar', { name: 'Actions' })).gap).toBe(
      `${lightTokens.comp.buttonGroup.gap}px`,
    );
  });
});
