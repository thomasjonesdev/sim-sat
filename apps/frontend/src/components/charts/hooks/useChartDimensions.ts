import { useMemo } from 'react';

export interface ChartMargin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ChartDimensions {
  chartWidth: number;
  innerWidth: number;
  innerHeight: number;
  isResponsive: boolean;
}

interface UseChartDimensionsProps {
  width?: number | string;
  height: number;
  margin: ChartMargin;
}

export const useChartDimensions = ({
  width = "100%",
  height,
  margin
}: UseChartDimensionsProps): ChartDimensions => {
  return useMemo(() => {
    const isResponsive = typeof width === 'string';
    const chartWidth = isResponsive ? 500 : width; // fallback for calculations
    const innerWidth = chartWidth - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    return {
      chartWidth,
      innerWidth,
      innerHeight,
      isResponsive
    };
  }, [width, height, margin]);
}; 