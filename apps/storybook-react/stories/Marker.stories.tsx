import { Marker, type MarkerVariant } from '@ghds/react/marker';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';

const VARIANTS: MarkerVariant[] = ['default', 'success', 'info', 'danger'];

const proseStyle = {
  maxWidth: 520,
  fontFamily: 'var(--sys-typography-body-fontFamily)',
  fontSize: 'var(--sys-typography-body-fontSize)',
  color: 'var(--sys-color-text-primary)',
  lineHeight: 1.7,
};

const meta = {
  title: 'Components/Marker',
  component: Marker,
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS },
  },
  args: { variant: 'default', children: 'highlighted' },
} satisfies Meta<typeof Marker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <p style={proseStyle}>
      The hand-drawn <Marker {...args} /> stroke sits behind the words, so they stay readable.
    </p>
  ),
};

export const Variants: Story = {
  render: () => (
    <p style={proseStyle}>
      Highlight tones read as intent: <Marker variant="default">default</Marker>,{' '}
      <Marker variant="success">success</Marker>, <Marker variant="info">info</Marker>, and{' '}
      <Marker variant="danger">danger</Marker> each paint a different sketchy colour.
    </p>
  ),
};

/** Visual-regression guard: the hachure stroke stays scoped on an opaque dark surface. */
export const OnOpaqueSurfaceDark: Story = {
  render: () => (
    <div
      data-theme="dark"
      style={{ background: 'var(--sys-color-bg-surface)', padding: 'var(--sys-spacing-lg)' }}
    >
      <p style={proseStyle}>
        On a dark surface the <Marker variant="default">default</Marker> and{' '}
        <Marker variant="info">info</Marker> highlights keep their words legible.
      </p>
    </div>
  ),
};

/**
 * GHD-85: the highlight is measured per line box of the inline `<mark>`, so it
 * paints in a real browser (a ResizeObserver sees inline boxes as 0×0) and
 * covers every line when the text wraps. For each line box of the mark, some
 * highlighter stroke must overlap it.
 */
async function expectEveryLineHighlighted(mark: HTMLElement, minLines: number): Promise<void> {
  await waitFor(() => {
    const lines = Array.from(mark.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    expect(lines.length).toBeGreaterThanOrEqual(minLines);
    const strokes = Array.from(mark.querySelectorAll('svg path')).map((p) =>
      p.getBoundingClientRect(),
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

/** An inline highlight inside running text paints without any `display` workaround. */
export const InlineHighlight: Story = {
  render: () => (
    <p style={proseStyle}>
      Inline text gets a <Marker data-testid="inline-marker">hand-drawn highlight</Marker> in place.
    </p>
  ),
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector<HTMLElement>('[data-testid="inline-marker"]');
    expect(mark).not.toBeNull();
    if (mark === null) return;
    expect(getComputedStyle(mark).display).toBe('inline');
    await expectEveryLineHighlighted(mark, 1);
  },
};

/** Highlighted text that wraps onto a second line is highlighted on both lines. */
export const WrapsAcrossLines: Story = {
  render: () => (
    <p style={{ ...proseStyle, maxWidth: 240 }}>
      Wrapping:{' '}
      <Marker data-testid="wrapping-marker" variant="info">
        this highlighted phrase wraps across two lines
      </Marker>{' '}
      and keeps going.
    </p>
  ),
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector<HTMLElement>('[data-testid="wrapping-marker"]');
    expect(mark).not.toBeNull();
    if (mark === null) return;
    await expectEveryLineHighlighted(mark, 2);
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
 * For each line box of the mark, the strokes centred on that line must span at
 * least `minCoverage` of its width (client space), so a highlight that lands on
 * only part of the text — or beside it — fails.
 */
async function expectLinesSpanned(
  mark: HTMLElement,
  minLines: number,
  minCoverage = 0.8,
): Promise<void> {
  await waitFor(() => {
    const lines = Array.from(mark.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    expect(lines.length).toBeGreaterThanOrEqual(minLines);
    const strokes = Array.from(mark.querySelectorAll('svg path')).map((p) =>
      p.getBoundingClientRect(),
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

/**
 * Review of GHD-85: line boxes are viewport-space rects, but the svg they are
 * drawn into is scaled with its container. They must be mapped into the svg's
 * own coordinates, or a `scale(0.5)` highlight covers only half the text.
 */
export const InScaledContainer: Story = {
  render: () => (
    <div style={{ transform: 'scale(0.5)', transformOrigin: '0 0' }}>
      <p style={{ ...proseStyle, maxWidth: 360 }}>
        Scaled:{' '}
        <Marker data-testid="scaled-marker">this highlighted phrase wraps across lines</Marker> and
        keeps going.
      </p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector<HTMLElement>('[data-testid="scaled-marker"]');
    expect(mark).not.toBeNull();
    if (mark === null) return;
    await expectLinesSpanned(mark, 2);
  },
};

/**
 * A rotated container: the svg's bounding box is not its origin, and it moves
 * as the svg grows. Measuring against it misplaces the strokes (and fed back
 * into an endless render loop in Firefox).
 */
export const InRotatedContainer: Story = {
  render: () => (
    <div style={{ transform: 'rotate(-179deg)', margin: 'var(--sys-spacing-lg)' }}>
      <p style={{ ...proseStyle, maxWidth: 360 }}>
        Rotated:{' '}
        <Marker data-testid="rotated-marker">this highlighted phrase wraps across lines</Marker> and
        keeps going.
      </p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector<HTMLElement>('[data-testid="rotated-marker"]');
    expect(mark).not.toBeNull();
    if (mark === null) return;
    await expectLinesSpanned(mark, 2);
  },
};

/**
 * A Marker inside an inline `<em>`: its parent never reports a resize, so the
 * block that actually wraps the text must be observed. Narrowing the paragraph
 * (no window resize, no React render) must highlight the newly wrapped lines.
 */
export const InInlineWrapperResized: Story = {
  render: () => (
    <p data-testid="resizable-block" style={{ ...proseStyle, width: 520, maxWidth: 'none' }}>
      Wrapped in emphasis:{' '}
      <em>
        <Marker data-testid="nested-marker" variant="success">
          a highlighted phrase inside an em
        </Marker>
      </em>{' '}
      and more.
    </p>
  ),
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector<HTMLElement>('[data-testid="resizable-block"]');
    const mark = canvasElement.querySelector<HTMLElement>('[data-testid="nested-marker"]');
    expect(block).not.toBeNull();
    expect(mark).not.toBeNull();
    if (block === null || mark === null) return;
    await expectLinesSpanned(mark, 1);
    await nextFrames();
    block.style.width = '160px';
    await expectLinesSpanned(mark, 2);
    await nextFrames();
    block.style.width = '520px';
    await expectLinesSpanned(mark, 1);
  },
};
