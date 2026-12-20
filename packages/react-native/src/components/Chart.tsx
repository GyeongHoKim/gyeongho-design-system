import { line, path, rectangle, type SketchDrawable } from '@ghds/sketch-core';
import { useTheme } from '@shopify/restyle';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useMeasuredSeed } from '../sketch/useSketch.js';
import { Box, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';

/** One data point in a {@link Chart}. */
export interface ChartDatum {
  label: string;
  value: number;
}

/** Colour series index (1–5), mapped to `comp.chart.series.*`. */
export type ChartSeries = 1 | 2 | 3 | 4 | 5;

/** Props for {@link Chart}. */
export interface ChartProps {
  /** `'bar'` draws vertical bars; `'line'` draws a connected line. */
  type: 'bar' | 'line';
  /** The data points, left to right. */
  data: ChartDatum[];
  /** Which colour series to use. Defaults to `1`. */
  series?: ChartSeries;
  /** Plot height in px. Defaults to a token-derived value. */
  height?: number;
  /**
   * Accessible summary of the chart. With it the chart is one image element to
   * screen readers; without it the chart is hidden from them.
   */
  accessibilityLabel?: string;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * A minimal hand-drawn chart (bar or line) rendered with `react-native-svg`.
 * The geometry is sketched by `@ghds/sketch-core` (so bars/lines match the rest
 * of GHDS), and every colour comes from `@ghds/tokens` — the categorical series
 * palette is `comp.chart.series.1…5` (which alias `sys.color.chart.*`), with the
 * axis in `comp.chart.axis`. A labelled chart is a single `accessible` image
 * element (iOS only reads a View's label when `accessible` is true); its SVG
 * marks and axis text are not read separately. An unlabelled chart is hidden.
 */
export function Chart({ type, data, series = 1, height, accessibilityLabel, testID }: ChartProps) {
  const theme = useTheme<Theme>();
  const { onLayout, size, seed } = useMeasuredSeed();
  const { width } = size;

  const plotHeight = height ?? theme.spacing['2xl'] * 3;
  const inset = theme.borderWidths.default * 2;
  const strokeWidth = theme.chartStrokeWidth;
  const seriesColor = theme.colors[`chartSeries${series}` as const];

  const { marks, baseline } = useMemo<{
    marks: { id: string; drawable: SketchDrawable }[];
    baseline: SketchDrawable | null;
  }>(() => {
    if (width <= 0 || data.length === 0) {
      return { marks: [], baseline: null };
    }
    const plotWidth = width - inset * 2;
    const usableHeight = plotHeight - inset * 2;
    const maxValue = Math.max(...data.map((d) => d.value), 0) || 1;
    const band = plotWidth / data.length;
    const opts = { roughness: theme.chartSketch.roughness, bowing: theme.chartSketch.bowing, seed };
    const baselineY = plotHeight - inset;

    const axis = line(inset, baselineY, width - inset, baselineY, opts);

    if (type === 'bar') {
      const barWidth = band * 0.6;
      const bars = data.map((datum, i) => {
        const barHeight = Math.max((datum.value / maxValue) * usableHeight, 1);
        const x = inset + i * band + (band - barWidth) / 2;
        const y = baselineY - barHeight;
        return {
          id: `${datum.label}-${i}`,
          drawable: rectangle(x, y, barWidth, barHeight, { ...opts, fillStyle: 'solid' }),
        };
      });
      return { marks: bars, baseline: axis };
    }

    const points = data.map((datum, i) => {
      const x = inset + i * band + band / 2;
      const y = baselineY - (datum.value / maxValue) * usableHeight;
      return `${x} ${y}`;
    });
    const d = `M ${points.join(' L ')}`;
    return { marks: [{ id: 'line', drawable: path(d, opts) }], baseline: axis };
  }, [
    width,
    data,
    type,
    plotHeight,
    inset,
    seed,
    theme.chartSketch.roughness,
    theme.chartSketch.bowing,
  ]);

  return (
    <Box
      testID={testID}
      accessible={accessibilityLabel ? true : undefined}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={accessibilityLabel ? undefined : true}
      importantForAccessibility={accessibilityLabel ? undefined : 'no-hide-descendants'}
      // react-native-web drops the two native-only props above; `aria-hidden`
      // keeps an unlabelled chart's axis text out of the browser tree.
      aria-hidden={accessibilityLabel ? undefined : true}
    >
      <View onLayout={onLayout} style={{ width: '100%', height: plotHeight }}>
        {width > 0 && (
          <Svg width={width} height={plotHeight}>
            {/* A zero-length segment sketches to the same path data on both
                passes, so the data cannot be the key (GHD-118). */}
            {baseline?.strokePaths.map((d, i) => (
              <Path
                // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
                key={`axis-${i}`}
                d={d}
                stroke={theme.colors.chartAxis}
                strokeWidth={strokeWidth}
                fill="none"
                strokeLinecap="round"
              />
            ))}
            {marks.flatMap((mark) => [
              // Bars use the `solid` fill: closed rings painted as regions,
              // as in the React Chart.
              ...mark.drawable.fillPaths.map((d, i) => (
                <Path
                  // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
                  key={`fill-${mark.id}-${i}`}
                  d={d}
                  fill={seriesColor}
                  fillRule="evenodd"
                  stroke="none"
                />
              )),
              ...mark.drawable.strokePaths.map((d, i) => (
                <Path
                  // biome-ignore lint/suspicious/noArrayIndexKey: paths are a fixed, ordered IR list
                  key={`stroke-${mark.id}-${i}`}
                  d={d}
                  stroke={seriesColor}
                  strokeWidth={strokeWidth}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )),
            ])}
          </Svg>
        )}
      </View>
      <Box flexDirection="row" marginTop="xs">
        {data.map((datum, i) => (
          <Box
            // biome-ignore lint/suspicious/noArrayIndexKey: labels may repeat, as the bar ids allow
            key={`${datum.label}-${i}`}
            flex={1}
            alignItems="center"
          >
            <Text variant="caption" color="chartText" numberOfLines={1}>
              {datum.label}
            </Text>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
