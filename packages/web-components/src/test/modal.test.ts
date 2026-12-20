import { afterEach, describe, expect, it } from 'vitest';
import { GhModal } from '../components/modal.js';
import { cleanup } from './fixture.js';

// Opening, closing and naming are covered in dialog-contract.test.ts.
describe('gh-modal', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-modal')).toBe(GhModal);
  });
});
