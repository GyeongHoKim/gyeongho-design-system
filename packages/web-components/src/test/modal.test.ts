import { describe, expect, it } from 'vitest';
import { GhModal } from '../components/modal.js';

// Opening, closing and naming are covered in dialog-contract.test.ts.
describe('gh-modal', () => {
  it('registers as a custom element', () => {
    expect(customElements.get('gh-modal')).toBe(GhModal);
  });
});
