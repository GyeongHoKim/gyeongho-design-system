import { afterEach, expect, it } from 'vitest';
import '../components/checkbox-group.js';
import type { GhCheckbox } from '../components/checkbox.js';
import { cleanup, mount, settle } from './fixture.js';

// This file registers gh-checkbox only after the group has rendered, as a page
// does when it loads the group's bundle before the checkbox's.
afterEach(cleanup);

it('disables a checkbox defined after the group and enables it again with the group', async () => {
  const group = document.createElement('gh-checkbox-group');
  group.innerHTML = '<gh-checkbox></gh-checkbox>';
  group.disabled = true;
  await mount(group);
  await settle(group);

  await import('../components/checkbox.js');
  const checkbox = group.querySelector<GhCheckbox>('gh-checkbox');
  if (!checkbox) {
    throw new Error('gh-checkbox missing');
  }
  await settle(checkbox);
  expect(checkbox.disabled).toBe(true);

  group.disabled = false;
  await settle(group);
  expect(checkbox.disabled).toBe(false);
});
