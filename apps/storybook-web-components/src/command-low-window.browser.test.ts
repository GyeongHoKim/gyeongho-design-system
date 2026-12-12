/**
 * GHD-136: in a low window the list of `<gh-command>` shrinks to the space left in the
 * dialog, so the highlighted command stays visible. Layout needs a real browser.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/command';
import type { GhCommand } from '@ghds/web-components/command';
import { page, userEvent } from '@vitest/browser/context';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('a long gh-command in windows of different heights (GHD-136)', () => {
  let host: GhCommand;

  const query = (selector: string) => host.shadowRoot?.querySelector(selector) as HTMLElement;
  const rect = (selector: string) => query(selector).getBoundingClientRect();

  async function open(height: number, count: number): Promise<void> {
    await page.viewport(500, height);
    document.body.innerHTML = '<gh-command></gh-command>';
    host = document.querySelector('gh-command') as GhCommand;
    host.items = Array.from({ length: count }, (_, i) => ({
      value: `o${i + 1}`,
      label: `Option ${i + 1}`,
    }));
    host.open = true;
    await vi.waitFor(() => expect(host.shadowRoot?.activeElement).toBe(query('.search')));
  }

  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each([240, 360])('shows the highlighted last command in a %ipx window', async (height) => {
    await open(height, 60);
    await userEvent.keyboard('{ArrowUp}');
    await vi.waitFor(() => {
      expect(query('.highlighted').textContent?.trim()).toBe('Option 60');
      expect(rect('.highlighted').bottom).toBeLessThanOrEqual(rect('.list').bottom);
    });
    expect(rect('.highlighted').top).toBeGreaterThanOrEqual(rect('.list').top);
    expect(rect('.list').bottom).toBeLessThanOrEqual(rect('dialog').bottom);
    expect(rect('dialog').bottom).toBeLessThanOrEqual(height);
    expect(rect('.search').top).toBeGreaterThanOrEqual(rect('dialog').top);
  });

  it('keeps room for one command when the window has none left', async () => {
    await open(100, 60);
    expect(rect('.list').height).toBeGreaterThanOrEqual(rect('.item').height);
  });

  it('keeps the list 20rem high in a window with enough room', async () => {
    await open(600, 60);
    expect(rect('.list').height).toBe(320);
    expect(rect('.list').bottom).toBeLessThanOrEqual(rect('dialog').bottom);
  });

  it('keeps a short list as high as its commands', async () => {
    await open(600, 2);
    const list = query('.list');
    expect(list.scrollHeight).toBe(list.clientHeight);
    expect(rect('.list').height).toBeLessThan(100);
  });
});
