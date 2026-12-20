import { tokens } from '@ghds/tokens';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { toPx } from '../lib/units.js';
import { expectTracesRoundedRect, renderWithPinnedSeed } from '../test/sketch.js';
import { Progress } from './Progress.js';

describe('Progress', () => {
  const SKETCH = {
    roughness: tokens.comp.progress.sketch.roughness,
    bowing: tokens.comp.progress.sketch.bowing,
    fillStyle: 'solid',
  } as const;
  const radius = toPx(tokens.comp.progress.radius);

  it('traces the rail and fill with comp.progress.radius, like their pill clip (GHD-75)', () => {
    const { container } = renderWithPinnedSeed(<Progress value={50} label="x" />);
    // The rail and the fill each measure the whole mock box.
    const svgs = [...container.querySelectorAll('svg')];
    expect(svgs).toHaveLength(2);
    for (const svg of svgs) {
      expectTracesRoundedRect(svg, radius, SKETCH);
    }
  });

  it('exposes a determinate progressbar with aria values', () => {
    render(<Progress value={40} label="Upload" />);
    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
  });

  it('can be named by visible text through aria-labelledby (GHD-107)', () => {
    render(
      <>
        <span id="upload-title">Uploading photos</span>
        <Progress value={40} aria-labelledby="upload-title" />
      </>,
    );
    expect(screen.getByRole('progressbar', { name: 'Uploading photos' })).toBeInTheDocument();
  });

  it('lets aria-label win over label, but not when it is undefined (GHD-107)', () => {
    const { rerender } = render(<Progress value={40} label="Upload" aria-label="Photos" />);
    expect(screen.getByRole('progressbar')).toHaveAccessibleName('Photos');
    rerender(<Progress value={40} label="Upload" aria-label={undefined} />);
    expect(screen.getByRole('progressbar')).toHaveAccessibleName('Upload');
  });

  it('respects a custom max', () => {
    render(<Progress value={3} max={5} label="Steps" />);
    const bar = screen.getByRole('progressbar', { name: 'Steps' });
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(bar).toHaveAttribute('aria-valuemax', '5');
  });

  it('omits aria-valuenow when indeterminate', () => {
    render(<Progress label="Loading" />);
    const bar = screen.getByRole('progressbar', { name: 'Loading' });
    expect(bar).not.toHaveAttribute('aria-valuenow');
  });

  it('treats a NaN value as indeterminate (no aria-valuenow)', () => {
    render(<Progress value={Number.NaN} label="Loading" />);
    const bar = screen.getByRole('progressbar', { name: 'Loading' });
    expect(bar).not.toHaveAttribute('aria-valuenow');
  });

  it('renders sketch rail and fill geometry', () => {
    const { container } = render(<Progress value={50} label="x" />);
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll('svg path').length).toBeGreaterThan(0);
  });

  it('traces the rail with a caller style.borderRadius; the fill keeps its own pill clip (GHD-75)', () => {
    const { container } = renderWithPinnedSeed(
      <Progress value={50} label="x" style={{ borderRadius: 0 }} />,
    );
    const [railSvg, fillSvg] = [...container.querySelectorAll('svg')];
    if (!railSvg || !fillSvg) throw new Error('the progress bar draws no rail or fill');
    expectTracesRoundedRect(railSvg, 0, SKETCH);
    expectTracesRoundedRect(fillSvg, radius, SKETCH);
  });
});
