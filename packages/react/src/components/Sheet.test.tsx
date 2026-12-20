import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { describeDialogContract } from '../test/dialogContract.js';
import { Sheet } from './Sheet.js';

describe('Sheet', () => {
  describeDialogContract(Sheet);

  it('anchors to the given side', () => {
    render(
      <Sheet open onClose={() => {}} side="left" title="Filters">
        <p>Body</p>
      </Sheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveAttribute('data-side', 'left');
  });

  it('anchors to the right by default', () => {
    render(
      <Sheet open onClose={() => {}} title="Filters">
        <p>Body</p>
      </Sheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveAttribute('data-side', 'right');
  });
});
