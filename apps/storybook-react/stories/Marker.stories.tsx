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
