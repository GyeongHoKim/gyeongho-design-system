import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { darkTheme, renderWithTheme } from '../test-utils.js';
import { lightTheme } from '../theme/theme.js';
import { Chart, type ChartDatum } from './Chart.js';

const DATA: ChartDatum[] = [
  { label: 'Jan', value: 12 },
  { label: 'Feb', value: 19 },
  { label: 'Mar', value: 7 },
];

describe('Chart', () => {
  it('renders a bar chart with its axis labels', () => {
    renderWithTheme(
      <Chart type="bar" data={DATA} accessibilityLabel="Monthly signups" testID="chart" />,
    );
    expect(screen.getByTestId('chart')).toHaveAttribute('aria-label', 'Monthly signups');
    expect(screen.getByText('Jan')).toBeInTheDocument();
    expect(screen.getByText('Mar')).toBeInTheDocument();
  });

  it('renders a line chart in dark theme', () => {
    renderWithTheme(<Chart type="line" data={DATA} series={3} testID="chart" />, darkTheme);
    expect(screen.getByTestId('chart')).toBeInTheDocument();
    expect(screen.getByText('Feb')).toBeInTheDocument();
  });

  it('renders without error for empty data', () => {
    renderWithTheme(<Chart type="bar" data={[]} testID="chart" />);
    expect(screen.getByTestId('chart')).toBeInTheDocument();
  });

  // Bars use sketch-core's `solid` fill, whose closed rings must be painted as
  // regions, as the React Chart does; stroking them leaves hollow bars (GHD-96).
  it('paints bars as solid regions in the series color', () => {
    const { container } = renderWithTheme(<Chart type="bar" data={DATA} testID="chart" />);
    act(() => {
      // jsdom never lays out: fire react-native-web's stored onLayout handler
      // on the plot view, the chart's first child.
      const plot = screen.getByTestId('chart').firstElementChild as HTMLElement & {
        __reactLayoutHandler?: (e: unknown) => void;
      };
      plot.__reactLayoutHandler?.({
        nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 160 } },
      });
    });
    const paths = Array.from(container.querySelectorAll('svg path'));
    // Precondition: the layout fired and the chart drew its marks.
    expect(paths.length).toBeGreaterThan(0);
    const filled = paths.filter((p) => p.getAttribute('fill') !== 'none');
    expect(filled.length).toBeGreaterThanOrEqual(DATA.length);
    for (const path of filled) {
      expect(path.getAttribute('fill')).toBe(lightTheme.colors.chartSeries1);
      expect(path.getAttribute('fill-rule')).toBe('evenodd');
      expect(path.getAttribute('stroke')).toBe('none');
    }
  });
});
