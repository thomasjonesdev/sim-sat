// Main Chart Components
export { MultiLineChart } from './MultiLineChart';
export { DualAxisChart } from './DualAxisChart';
export { Sparkline } from './Sparkline';

// Component Building Blocks
export { ChartContainer } from './ChartContainer';
export { ChartGrid } from './ChartGrid';
export { ChartLine } from './ChartLine';
export { ChartLegend } from './ChartLegend';
export { TimeAxis, LeftAxis, RightAxis } from './ChartAxis';

// Custom Hooks
export { useChartDimensions } from './hooks/useChartDimensions';
export { useChartScales, useDualAxisScales } from './hooks/useChartScales';

// Types and Interfaces
export type { LineConfig } from './MultiLineChart';
export type { AxisConfig } from './DualAxisChart';
export type { LegendItem } from './ChartLegend';
export type { DataPoint } from './hooks/useChartScales';
export type { ChartMargin, ChartDimensions } from './hooks/useChartDimensions';

// Legacy re-exports for backward compatibility (remove these in a future version)
export { MultiLineChart as VisxMultiLineChart } from './MultiLineChart';
export { DualAxisChart as VisxDualAxisChart } from './DualAxisChart';
export { Sparkline as VisxSparkline } from './Sparkline';
