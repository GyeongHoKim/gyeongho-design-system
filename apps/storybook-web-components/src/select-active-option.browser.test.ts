/**
 * GHD-127: the highlighted option of `<gh-select>` / `<gh-combobox>` reaches
 * Chromium's accessibility tree, which is what a screen reader reads.
 *
 * jsdom cannot check this: it accepts an `ariaActiveDescendantElement` in
 * another shadow root, which browsers ignore.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/web-components/combobox';
import '@ghds/web-components/select';
import { cdp, userEvent } from '@vitest/browser/context';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

interface FrameTree {
  frame: { id: string; url: string };
  childFrames?: FrameTree[];
}

/** The fields of a CDP `Accessibility.AXNode` this test reads. */
interface AXNode {
  nodeId: string;
  parentId?: string;
  ignored: boolean;
  backendDOMNodeId?: number;
  role?: { value?: unknown };
  name?: { value?: unknown };
  properties?: {
    name: string;
    value: { relatedNodes?: { backendDOMNodeId: number }[] };
  }[];
}

type Field = HTMLElement & {
  options: { value: string; label: string; disabled?: boolean }[];
  updateComplete: Promise<boolean>;
};

/** The CDP frame id of the document this test runs in (an iframe of the runner). */
async function ownFrameId(): Promise<string> {
  const { frameTree }: { frameTree: FrameTree } = await cdp().send('Page.getFrameTree');
  const stack: FrameTree[] = [frameTree];
  for (let tree = stack.pop(); tree; tree = stack.pop()) {
    if (tree.frame.url === location.href) return tree.frame.id;
    stack.push(...(tree.childFrames ?? []));
  }
  throw new Error(`no CDP frame for ${location.href}`);
}

async function axTree(): Promise<AXNode[]> {
  const { nodes }: { nodes: AXNode[] } = await cdp().send('Accessibility.getFullAXTree', {
    frameId: await ownFrameId(),
  });
  return nodes;
}

const byRole = (nodes: AXNode[], role: string): AXNode[] =>
  nodes.filter((node) => !node.ignored && node.role?.value === role);

/** The name of the option the combobox node points to, or `null`. */
async function activeOption(): Promise<unknown> {
  const nodes = await axTree();
  const related = byRole(nodes, 'combobox')[0]?.properties?.find(
    ({ name }) => name === 'activedescendant',
  )?.value.relatedNodes;
  const id = related?.[0]?.backendDOMNodeId;
  return (
    nodes.find((node) => id !== undefined && node.backendDOMNodeId === id)?.name?.value ?? null
  );
}

/** The listbox's name, and the names of the options in it, with only unnamed boxes between. */
async function listboxContents(): Promise<{ name: unknown; options: unknown[] }> {
  const nodes = await axTree();
  const listbox = byRole(nodes, 'listbox')[0];
  const parentOf = (node: AXNode): AXNode | undefined => {
    let parent = nodes.find(({ nodeId }) => nodeId === node.parentId);
    while (parent && (parent.ignored || parent.role?.value === 'generic')) {
      const next: string | undefined = parent.parentId;
      parent = nodes.find(({ nodeId }) => nodeId === next);
    }
    return parent;
  };
  return {
    name: listbox?.name?.value,
    options: byRole(nodes, 'option')
      .filter((option) => parentOf(option) === listbox)
      .map((option) => option.name?.value),
  };
}

describe.each([
  ['gh-select', 'button'],
  ['gh-combobox', 'input'],
])('the highlighted option of %s in the accessibility tree (GHD-127)', (tag, controlSelector) => {
  beforeEach(async () => {
    document.body.innerHTML = `<${tag} label="City"></${tag}>`;
    const host = document.querySelector(tag) as Field;
    host.options = [
      { value: 'seoul', label: 'Seoul' },
      { value: 'new york', label: 'New York' },
      { value: 'paris', label: 'Paris', disabled: true },
      { value: 'oslo', label: 'Oslo' },
    ];
    await host.updateComplete;
    host.shadowRoot?.querySelector<HTMLElement>(controlSelector)?.focus();
    await userEvent.keyboard('{Escape}');
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('follows the arrow keys, and is gone once the list closes', async () => {
    await expect.poll(activeOption).toBeNull();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(activeOption).toBe('Seoul');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(activeOption).toBe('New York');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(activeOption).toBe('Oslo');
    await userEvent.keyboard('{Escape}');
    await expect.poll(activeOption).toBeNull();
  });

  it('keeps the options in a named listbox', async () => {
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(listboxContents).toEqual({
      name: 'City',
      options: ['Seoul', 'New York', 'Paris', 'Oslo'],
    });
  });
});
