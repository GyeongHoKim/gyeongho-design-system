import { line, rectangle, type SketchDrawable } from '@ghds/sketch-core';
import { tokens } from '@ghds/tokens';
import { type CSSProperties, useMemo } from 'react';
import { cssVars } from '../lib/cssVars.js';
import { toPx } from '../lib/units.js';

/** Kind of chart to render. */
export type ChartType = 'bar' | 'line';

/** One data series. */
export interface ChartSeries {
  name: string;
  data: number[];
}

export interface ChartProps {
  /** `'bar'` or `'line'`. */
  type: ChartType;
  /** The series to plot (shares the same category axis). */
  series: ChartSeries[];
  /** X-axis category labels (one per data point). */
  categories?: string[];
  /** SVG width in px. Defaults to `480`. */
  width?: number;
  /** SVG height in px. Defaults to `280`. */
  height?: number;
  /** Show the series legend. Defaults to `true`. */
  legend?: boolean;
  /** Accessible label describing the chart. */
  'aria-label'?: string;
}

const chart = tokens.comp.chart;
const c = cssVars.comp.chart;
const STROKE_WIDTH = toPx(chart.stroke.width);
/** Fixed base seed so geometry is deterministic across renders/SSR/snapshots. */
const SEED_BASE = 1337;
const SERIES_KEYS = ['1', '2', '3', '4', '5'] as const;

function seriesColor(index: number): string {
  const key = SERIES_KEYS[index % SERIES_KEYS.length] as (typeof SERIES_KEYS)[number];
  return c.series[key];
}

interface PathBundle {
  readonly drawable: SketchDrawable;
  readonly stroke: string;
  readonly fill?: string;
  readonly key: string;
}

// No spacing token is 40px. The web chart uses sys.spacing.xl (32) on this side.
const PLOT_LEFT = 40;
const PLOT_PADDING = {
  top: toPx(tokens.sys.spacing.md),
  right: toPx(tokens.sys.spacing.md),
  bottom: toPx(tokens.sys.spacing.xl),
  left: PLOT_LEFT,
};
/** Share of each category slot left empty, half on each side of its bars. */
const BAR_GROUP_GAP = 0.2;
/** Distance from the x axis down to the text baseline of a category label. */
const CATEGORY_LABEL_DROP = 20;

interface PlotLayout {
  readonly plotW: number;
  readonly baseline: number;
  /** Width of one category: a bar group, or the gap between two line points. */
  readonly slotWidth: number;
  /** Where category `pi` starts: the left edge of its bar group, or its line point. */
  slotX(pi: number): number;
  yFor(value: number): number;
}

function plotLayout(
  type: ChartType,
  width: number,
  height: number,
  pointCount: number,
  maxValue: number,
): PlotLayout {
  const plotW = Math.max(1, width - PLOT_PADDING.left - PLOT_PADDING.right);
  const plotH = Math.max(1, height - PLOT_PADDING.top - PLOT_PADDING.bottom);
  const baseline = PLOT_PADDING.top + plotH;
  // Bars split the axis into one slot per category; a line runs its first and
  // last points to the two ends of the axis.
  const slotWidth =
    type === 'bar' ? plotW / Math.max(1, pointCount) : plotW / Math.max(1, pointCount - 1);
  return {
    plotW,
    baseline,
    slotWidth,
    slotX: (pi) => PLOT_PADDING.left + pi * slotWidth,
    yFor: (value) => PLOT_PADDING.top + plotH - (value / maxValue) * plotH,
  };
}

function plotPaths(type: ChartType, series: ChartSeries[], layout: PlotLayout, pointCount: number) {
  const { plotW, baseline, slotWidth, slotX, yFor } = layout;
  let seed = SEED_BASE;
  const opts = () => {
    seed += 1;
    return { roughness: chart.sketch.roughness, bowing: chart.sketch.bowing, seed };
  };

  // Axes: an L along the left and bottom edges of the plot.
  const axisPaths: PathBundle[] = [
    {
      drawable: line(PLOT_PADDING.left, PLOT_PADDING.top, PLOT_PADDING.left, baseline, opts()),
      stroke: c.axis,
      key: 'axis-y',
    },
    {
      drawable: line(PLOT_PADDING.left, baseline, PLOT_PADDING.left + plotW, baseline, opts()),
      stroke: c.axis,
      key: 'axis-x',
    },
  ];

  const dataPaths: PathBundle[] = [];
  if (pointCount === 0) {
    return { axisPaths, dataPaths };
  }
  if (type === 'bar') {
    const barGap = slotWidth * BAR_GROUP_GAP;
    const barWidth = Math.max(2, (slotWidth - barGap) / series.length);
    series.forEach((s, si) => {
      s.data.forEach((value, pi) => {
        const x = slotX(pi) + barGap / 2 + si * barWidth;
        const y = yFor(value);
        const h = Math.max(1, baseline - y);
        dataPaths.push({
          drawable: rectangle(x, y, barWidth, h, { ...opts(), fillStyle: 'solid' }),
          stroke: seriesColor(si),
          fill: seriesColor(si),
          key: `bar-${si}-${pi}`,
        });
      });
    });
  } else {
    series.forEach((s, si) => {
      for (let pi = 0; pi < s.data.length - 1; pi += 1) {
        const a = s.data[pi];
        const b = s.data[pi + 1];
        if (a === undefined || b === undefined) {
          continue;
        }
        dataPaths.push({
          drawable: line(slotX(pi), yFor(a), slotX(pi + 1), yFor(b), opts()),
          stroke: seriesColor(si),
          key: `line-${si}-${pi}`,
        });
      }
    });
  }
  return { axisPaths, dataPaths };
}

/**
 * A minimal hand-drawn chart (v1: `bar` and `line`). Renders one inline,
 * decorative `<svg>` whose geometry is generated by `@ghds/sketch-core`
 * (sketchy bars / line segments) using a fixed seed, so it is deterministic.
 * Series colours come from `@ghds/tokens` (`comp.chart.series.*`), axes/grid
 * from `comp.chart.*`. The chart carries an `aria-label`; a data table should
 * accompany it for full accessibility.
 */
export function Chart({
  type,
  series,
  categories,
  width = 480,
  height = 280,
  legend = true,
  'aria-label': ariaLabel,
}: ChartProps) {
  const pointCount = Math.max(0, ...series.map((s) => s.data.length));
  const maxValue = Math.max(1, ...series.flatMap((s) => s.data));

  const layout = useMemo(
    () => plotLayout(type, width, height, pointCount, maxValue),
    [type, width, height, pointCount, maxValue],
  );
  const { axisPaths, dataPaths } = useMemo(
    () => plotPaths(type, series, layout, pointCount),
    [type, series, layout, pointCount],
  );

  const renderBundle = (bundle: PathBundle) => (
    <g key={bundle.key}>
      {bundle.fill !== undefined &&
        bundle.drawable.fillPaths.map((d, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
            key={`f-${i}`}
            d={d}
            fill={bundle.fill}
            fillRule="evenodd"
            stroke="none"
          />
        ))}
      {bundle.drawable.strokePaths.map((d, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
          key={`s-${i}`}
          d={d}
          fill="none"
          stroke={bundle.stroke}
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );

  const labelStyle: CSSProperties = {
    fill: c.text,
    fontFamily: tokens.sys.typography.caption.fontFamily,
    fontSize: tokens.sys.typography.caption.fontSize,
  };

  return (
    <figure
      style={{
        margin: 0,
        display: 'inline-flex',
        flexDirection: 'column',
        gap: tokens.sys.spacing.sm,
      }}
    >
      <svg
        role="img"
        aria-label={ariaLabel}
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
      >
        {axisPaths.map(renderBundle)}
        {dataPaths.map(renderBundle)}
        {categories?.map((label, pi) => (
          <text
            // biome-ignore lint/suspicious/noArrayIndexKey: categories are a fixed, ordered list aligned to data points
            key={`cat-${pi}`}
            x={type === 'bar' ? layout.slotX(pi) + layout.slotWidth / 2 : layout.slotX(pi)}
            y={layout.baseline + CATEGORY_LABEL_DROP}
            textAnchor="middle"
            style={labelStyle}
          >
            {label}
          </text>
        ))}
      </svg>
      {legend && series.length > 0 && (
        <ul
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: tokens.sys.spacing.md,
            margin: 0,
            padding: 0,
            listStyle: 'none',
          }}
        >
          {series.map((s, si) => (
            <li
              key={s.name}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: tokens.sys.spacing.xs,
                color: cssVars.sys.color.text.secondary,
                fontSize: tokens.sys.typography.caption.fontSize,
                fontFamily: tokens.sys.typography.caption.fontFamily,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '0.75rem',
                  height: '0.75rem',
                  borderRadius: tokens.sys.radius.sm,
                  background: seriesColor(si),
                  // The series keep their colours in high contrast mode, so the key does too.
                  forcedColorAdjust: 'none',
                }}
              />
              {s.name}
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
