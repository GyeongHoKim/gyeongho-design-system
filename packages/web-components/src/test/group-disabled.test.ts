import type { LitElement } from 'lit';
import { afterEach, describe, expect, it } from 'vitest';
import '../components/checkbox.js';
import '../components/checkbox-group.js';
import '../components/radio.js';
import '../components/radio-group.js';
import { cleanup, mount, settle } from './fixture.js';

type Disableable = LitElement & { disabled: boolean };

describe.each([
  { group: 'gh-checkbox-group', control: 'gh-checkbox' },
  { group: 'gh-radio-group', control: 'gh-radio' },
])('a disabled $group', ({ group, control }) => {
  afterEach(cleanup);

  async function render(markup: string, disabled: boolean): Promise<Disableable> {
    const el = document.createElement(group) as Disableable;
    el.innerHTML = markup;
    el.disabled = disabled;
    await mount(el);
    await settle(el);
    return el;
  }

  function controlsOf(root: ParentNode): Disableable[] {
    return Array.from(root.querySelectorAll<Disableable>(control));
  }

  function only(root: ParentNode): Disableable {
    const [first] = controlsOf(root);
    if (!first) {
      throw new Error(`${control} missing`);
    }
    return first;
  }

  it(`disables every slotted ${control}`, async () => {
    const el = await render(`<${control}></${control}><${control}></${control}>`, true);
    expect(controlsOf(el).map((c) => c.disabled)).toEqual([true, true]);
  });

  it(`leaves every slotted ${control} enabled in an enabled group`, async () => {
    const el = await render(`<${control}></${control}>`, false);
    expect(only(el).disabled).toBe(false);
  });

  it('follows the group when it is disabled and enabled again', async () => {
    const el = await render(`<${control}></${control}>`, false);
    el.disabled = true;
    await settle(el);
    expect(only(el).disabled).toBe(true);
    el.disabled = false;
    await settle(el);
    expect(only(el).disabled).toBe(false);
  });

  it('enables a control again when the group that disabled it from the start is enabled', async () => {
    const el = await render(`<${control}></${control}>`, true);
    el.disabled = false;
    await settle(el);
    expect(only(el).disabled).toBe(false);
  });

  it("keeps the consumer's own disabled when the group is enabled again", async () => {
    const el = await render(`<${control} disabled></${control}>`, true);
    el.disabled = false;
    await settle(el);
    expect(only(el).disabled).toBe(true);
  });

  it('disables a control again when the consumer enables it in a disabled group', async () => {
    const el = await render(`<${control} disabled></${control}>`, true);
    only(el).removeAttribute('disabled');
    await settle(el);
    expect(only(el).disabled).toBe(true);
  });

  it('disables a control added later', async () => {
    const el = await render('', true);
    el.append(document.createElement(control));
    await settle(el);
    expect(only(el).disabled).toBe(true);
  });

  it('enables a control that leaves the group', async () => {
    const el = await render(`<${control}></${control}>`, true);
    const moved = only(el);
    document.body.append(moved);
    await settle(el);
    expect(moved.disabled).toBe(false);
  });

  it('enables a control moved out of a group that stays detached', async () => {
    const el = await render(`<${control}></${control}>`, true);
    const moved = only(el);
    el.remove();
    document.body.append(moved);
    await settle(el);
    expect(moved.disabled).toBe(false);
  });
});
