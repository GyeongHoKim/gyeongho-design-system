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
