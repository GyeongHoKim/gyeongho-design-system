import { afterEach, describe, expect, it } from 'vitest';
import { GhDrawer } from '../components/drawer.js';
import { cleanup, mount } from './fixture.js';

// Opening, closing and naming are covered in dialog-contract.test.ts.
describe('gh-drawer', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-drawer')).toBe(GhDrawer);
  });

  it('renders a grabber handle hidden from assistive tech', async () => {
    const el = await mount(new GhDrawer());
    el.open = true;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.handle')?.getAttribute('aria-hidden')).toBe('true');
  });
});
