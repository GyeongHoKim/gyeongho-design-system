/**
 * GHD-141: the HTML a server sends, before React hydrates it. The hand-drawn fill
 * needs a measured box, so a label that can be read only on that fill needs another
 * one until then. Runs in normal and in high contrast mode (see vitest.config.ts).
 */
import '@ghds/tokens/css';
import { Badge } from '@ghds/react/badge';
import { Bubble } from '@ghds/react/bubble';
import { Button } from '@ghds/react/button';
import { Pagination } from '@ghds/react/pagination';
import { Toggle } from '@ghds/react/toggle';
import type { ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rendered } from './forcedColors';
import { labelContrasts } from './labelContrast';

/** WCAG 2.1 AA for normal text. */
const AA = 4.5;

const cases: [name: string, node: ReactNode][] = [
  ['Button primary', <Button key="0">Save</Button>],
  [
    'Button danger',
    <Button key="0" variant="danger">
      Delete
    </Button>,
  ],
  [
    'Button neutral',
    <Button key="0" variant="neutral">
      Cancel
    </Button>,
  ],
  [
    'Button as a link',
    <Button key="0" asChild>
      <a href="/docs/">Get started</a>
    </Button>,
  ],
  ...(['neutral', 'primary', 'success', 'warning', 'danger', 'info'] as const).map(
    (variant): [string, ReactNode] => [
      `Badge ${variant}`,
      <Badge key="0" variant={variant}>
        New
      </Badge>,
    ],
  ),
  ['Bubble received', <Bubble key="0">Hello</Bubble>],
  [
    'Bubble sent',
    <Bubble key="0" variant="sent">
      Hello
    </Bubble>,
  ],
  ['Pagination', <Pagination key="0" count={3} page={2} />],
  [
    'Toggle pressed',
    <Toggle key="0" defaultPressed>
      Bold
    </Toggle>,
  ],
];

function renderServerHtml(node: ReactNode, theme: string): HTMLElement {
  const host = document.createElement('div');
  host.dataset.theme = theme;
  host.style.background = 'var(--sys-color-bg-canvas)';
  host.innerHTML = renderToString(node);
  document.body.append(host);
  return host;
}

afterEach(() => document.body.replaceChildren());

describe.each(['light', 'dark'])('server-rendered components, %s theme (GHD-141)', (theme) => {
  it.each(cases)('%s: the labels can be read before hydration', (_name, node) => {
    const labels = labelContrasts(renderServerHtml(node, theme));
    expect(labels).not.toHaveLength(0);
    expect(labels.filter(({ contrast }) => contrast < AA)).toEqual([]);
  });

  it.each(cases)('%s: only the hand-drawn fill is left after hydration', async (_name, node) => {
    const host = renderServerHtml(node, theme);
    const onRecoverableError = vi.fn();
    const root = hydrateRoot(host, node, { onRecoverableError });
    // Each sketch is drawn once its own box is measured.
    await vi.waitFor(() => {
      expect(host.querySelector('svg path')).not.toBeNull();
      const filledBoxes = rendered(host).filter(
        (element) => getComputedStyle(element).backgroundColor !== 'rgba(0, 0, 0, 0)',
      );
      expect(filledBoxes).toEqual([]);
      expect(labelContrasts(host).filter(({ contrast }) => contrast < AA)).toEqual([]);
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    root.unmount();
  });
});
