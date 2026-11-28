/**
 * GHD-67: one `<gh-button>` is exactly one button (or link) in the real
 * accessibility tree.
 *
 * These run in Chromium (vitest browser mode + Playwright), not jsdom. Two
 * independent checks:
 * - Chromium's own accessibility tree, read over CDP. It honours
 *   `ElementInternals.role`, which DOM-walking queries (Testing Library) ignore,
 *   so a role on the host shows up here as a second button.
 * - A Playwright-style role query (`page.getByRole`), as the issue describes.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/web-components/button';
import { cdp, page } from '@vitest/browser/context';
import { afterEach, describe, expect, it } from 'vitest';

/** The fields of a CDP `Page.FrameTree` this test reads. */
interface FrameTree {
  frame: { id: string; url: string };
  childFrames?: FrameTree[];
}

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

/** The fields of a CDP `Accessibility.AXNode` this test reads. */
interface AXNode {
  ignored: boolean;
  role?: { value?: unknown };
  name?: { value?: unknown };
}

/** Non-ignored nodes of Chromium's accessibility tree with the given role. */
async function axNodes(role: string): Promise<{ name: string }[]> {
  const frameId = await ownFrameId();
  const { nodes }: { nodes: AXNode[] } = await cdp().send('Accessibility.getFullAXTree', {
    frameId,
  });
  return nodes
    .filter((node) => !node.ignored && node.role?.value === role)
    .map((node) => ({ name: String(node.name?.value ?? '') }));
}

async function render(markup: string): Promise<void> {
  document.body.innerHTML = markup;
  const el = document.querySelector('gh-button') as
    | (HTMLElement & {
        updateComplete: Promise<boolean>;
      })
    | null;
  await el?.updateComplete;
}

describe('gh-button accessibility tree (GHD-67)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('exposes exactly one button, named by the host aria-label', async () => {
    await render('<gh-button aria-label="Switch to dark mode">Dark Mode</gh-button>');
    await expect.poll(() => axNodes('button')).toEqual([{ name: 'Switch to dark mode' }]);
    expect(page.getByRole('button', { name: 'Switch to dark mode' }).elements()).toHaveLength(1);
    expect(page.getByRole('button').elements()).toHaveLength(1);
  });

  it('names the button by its text when the host has no aria-label', async () => {
    await render('<gh-button>Save</gh-button>');
    await expect.poll(() => axNodes('button')).toEqual([{ name: 'Save' }]);
  });

  it('exposes exactly one link (and no button) in href mode', async () => {
    await render('<gh-button href="#ko" aria-label="View in Korean">한국어</gh-button>');
    await expect.poll(() => axNodes('link')).toEqual([{ name: 'View in Korean' }]);
    expect(await axNodes('button')).toEqual([]);
    expect(page.getByRole('link', { name: 'View in Korean' }).elements()).toHaveLength(1);
  });

  it('exposes exactly one link for a light-DOM anchor (GHD-71)', async () => {
    await render('<gh-button variant="primary"><a href="#start">Get started</a></gh-button>');
    await expect.poll(() => axNodes('link')).toEqual([{ name: 'Get started' }]);
    expect(await axNodes('button')).toEqual([]);
  });
});
