import '@ghds/web-components/marker';
import type { GhMarkerVariant } from '@ghds/web-components/marker';
import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';

const VARIANTS: GhMarkerVariant[] = ['default', 'success', 'info', 'danger'];

interface MarkerArgs {
  variant: GhMarkerVariant;
  text: string;
}

const meta: Meta<MarkerArgs> = {
  title: 'Components/Marker',
  tags: ['autodocs'],
  render: (args) =>
    html`<p style="font-family: var(--sys-typography-body-fontFamily); font-size: var(--sys-typography-title-fontSize);">
      The quick brown <gh-marker variant=${args.variant}>${args.text}</gh-marker> jumps over.
    </p>`,
  args: {
    variant: 'default',
    text: 'highlighted fox',
  },
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS },
    text: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<MarkerArgs>;

export const Default: Story = {};

export const Variants: Story = {
  render: () => html`
    <p style="font-family: var(--sys-typography-body-fontFamily); font-size: var(--sys-typography-title-fontSize); line-height: 2;">
      ${VARIANTS.map(
        (variant) => html`<gh-marker variant=${variant}>${variant}</gh-marker>&nbsp; `,
      )}
    </p>
  `,
};

export const Dark: Story = {
  render: () => html`
    <div data-theme="dark" style="background: var(--sys-color-bg-surface); padding: var(--sys-spacing-lg);">
      <p style="font-family: var(--sys-typography-body-fontFamily); font-size: var(--sys-typography-title-fontSize); line-height: 2; color: var(--sys-color-text-primary);">
        ${VARIANTS.map(
          (variant) => html`<gh-marker variant=${variant}>${variant}</gh-marker>&nbsp; `,
        )}
      </p>
    </div>
  `,
};

/**
 * GHD-85: every line box of the inline marker gets highlighter strokes, so a
 * phrase that wraps onto a second line is highlighted on both lines.
 */
async function expectEveryLineHighlighted(marker: HTMLElement, minLines: number): Promise<void> {
  await waitFor(() => {
    const lines = Array.from(marker.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    expect(lines.length).toBeGreaterThanOrEqual(minLines);
    const strokes = Array.from(marker.shadowRoot?.querySelectorAll('path.sketch-fill') ?? []).map(
      (p) => p.getBoundingClientRect(),
    );
    expect(strokes.length).toBeGreaterThan(0);
    for (const line of lines) {
      const covered = strokes.some(
        (s) =>
          s.left < line.right && s.right > line.left && s.top < line.bottom && s.bottom > line.top,
      );
      expect(covered).toBe(true);
    }
  });
}

export const WrapsAcrossLines: Story = {
  render: () => html`
    <p style="font-family: var(--sys-typography-body-fontFamily); font-size: var(--sys-typography-title-fontSize); max-width: 240px; line-height: 2;">
      Wrapping: <gh-marker data-testid="wrapping-marker" variant="info">this highlighted phrase wraps across two lines</gh-marker> and keeps going.
    </p>
  `,
  play: async ({ canvasElement }) => {
    const marker = canvasElement.querySelector<HTMLElement>('[data-testid="wrapping-marker"]');
    expect(marker).not.toBeNull();
    if (marker === null) return;
    await expectEveryLineHighlighted(marker, 2);
  },
};

/** Let pending resize-observer callbacks from the initial layout run first. */
function nextFrames(count = 2): Promise<void> {
  return new Promise((resolve) => {
    const step = (left: number): void => {
      if (left === 0) resolve();
      else requestAnimationFrame(() => step(left - 1));
    };
    step(count);
  });
}

/**
 * For each line box of the marker, the strokes centred on that line must span
 * at least `minCoverage` of its width (client space), so a highlight that lands
 * on only part of the text — or beside it — fails.
 */
async function expectLinesSpanned(
  marker: HTMLElement,
  minLines: number,
  minCoverage = 0.8,
): Promise<void> {
  await waitFor(() => {
    const lines = Array.from(marker.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    expect(lines.length).toBeGreaterThanOrEqual(minLines);
    const strokes = Array.from(marker.shadowRoot?.querySelectorAll('path.sketch-fill') ?? []).map(
      (p) => p.getBoundingClientRect(),
    );
    for (const line of lines) {
      const onLine = strokes.filter((s) => {
        const cy = (s.top + s.bottom) / 2;
        const cx = (s.left + s.right) / 2;
        return cy >= line.top && cy <= line.bottom && cx >= line.left && cx <= line.right;
      });
      expect(onLine.length).toBeGreaterThan(0);
      const left = Math.max(line.left, Math.min(...onLine.map((s) => s.left)));
      const right = Math.min(line.right, Math.max(...onLine.map((s) => s.right)));
      expect((right - left) / line.width).toBeGreaterThanOrEqual(minCoverage);
    }
  });
}

function getMarker(canvasElement: HTMLElement, testId: string): HTMLElement {
  const marker = canvasElement.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  expect(marker).not.toBeNull();
  return marker as HTMLElement;
}

/**
 * Line boxes are viewport-space rects, but the svg they are drawn into is
 * scaled with its container. They must be mapped into the svg's own
 * coordinates, or a `scale(0.5)` highlight covers only half the text.
 */
export const InScaledContainer: Story = {
  render: () => html`
    <div style="transform: scale(0.5); transform-origin: 0 0;">
      <p style="font-family: var(--sys-typography-body-fontFamily); font-size: var(--sys-typography-title-fontSize); max-width: 360px; line-height: 2;">
        Scaled: <gh-marker data-testid="scaled-marker">this highlighted phrase wraps across lines</gh-marker> and keeps going.
      </p>
    </div>
  `,
  play: async ({ canvasElement }) => {
    await expectLinesSpanned(getMarker(canvasElement, 'scaled-marker'), 2);
  },
};

/**
 * A rotated container: the svg's bounding box is not its origin, and it moves
 * as the svg grows, so measuring against it misplaces the strokes and can feed
 * back into endless re-measurement.
 */
export const InRotatedContainer: Story = {
  render: () => html`
    <div style="transform: rotate(-179deg); margin: var(--sys-spacing-lg);">
      <p style="font-family: var(--sys-typography-body-fontFamily); font-size: var(--sys-typography-title-fontSize); max-width: 360px; line-height: 2;">
        Rotated: <gh-marker data-testid="rotated-marker">this highlighted phrase wraps across lines</gh-marker> and keeps going.
      </p>
    </div>
  `,
  play: async ({ canvasElement }) => {
    await expectLinesSpanned(getMarker(canvasElement, 'rotated-marker'), 2);
  },
};

/**
 * Editing the slotted text resizes the highlight even when neither the host's
 * block nor the window resizes (Lit's `updated()` does not run for light-DOM
 * edits): both editing the existing text node and replacing it.
 */
export const SlottedTextChanges: Story = {
  render: () => html`
    <p style="font-family: var(--sys-typography-body-fontFamily); font-size: var(--sys-typography-title-fontSize); width: 640px; line-height: 2;">
      Label: <gh-marker data-testid="editable-marker">short</gh-marker> and more.
    </p>
  `,
  play: async ({ canvasElement }) => {
    const marker = getMarker(canvasElement, 'editable-marker');
    await expectLinesSpanned(marker, 1);
    await nextFrames();
    const text = marker.firstChild as Text;
    text.data = 'a considerably longer label';
    await expectLinesSpanned(marker, 1);
    await nextFrames();
    marker.replaceChildren(document.createTextNode('replaced with an even longer label'));
    await expectLinesSpanned(marker, 1);
  },
};

/**
 * A marker inside an inline `<em>`: its parent never reports a resize, so the
 * block that actually wraps the text must be observed. Narrowing the paragraph
 * (no window resize) must highlight the newly wrapped lines.
 */
export const InInlineWrapperResized: Story = {
  render: () => html`
    <p data-testid="resizable-block" style="font-family: var(--sys-typography-body-fontFamily); font-size: var(--sys-typography-title-fontSize); width: 640px; line-height: 2;">
      Wrapped in emphasis: <em><gh-marker data-testid="nested-marker" variant="success">a highlighted phrase inside an em</gh-marker></em> and more.
    </p>
  `,
  play: async ({ canvasElement }) => {
    const block = getMarker(canvasElement, 'resizable-block');
    const marker = getMarker(canvasElement, 'nested-marker');
    await expectLinesSpanned(marker, 1);
    await nextFrames();
    block.style.width = '160px';
    await expectLinesSpanned(marker, 2);
    await nextFrames();
    block.style.width = '640px';
    await expectLinesSpanned(marker, 1);
  },
};
