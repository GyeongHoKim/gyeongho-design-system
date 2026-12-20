import { afterEach, describe, expect, it } from 'vitest';
import { GhSheet } from '../components/sheet.js';
import { cleanup, mount } from './fixture.js';

// Opening, closing and naming are covered in dialog-contract.test.ts.
describe('gh-sheet', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-sheet')).toBe(GhSheet);
  });

  it('anchors to the requested side', async () => {
    const el = await mount(new GhSheet());
    el.side = 'left';
    el.open = true;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('dialog')?.getAttribute('data-side')).toBe('left');
  });
});
