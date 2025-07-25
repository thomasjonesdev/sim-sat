import React from 'react';
import { GridRows, GridColumns } from '@visx/grid';
import { ScaleTime, ScaleLinear } from 'd3-scale';

interface ChartGridProps {
  xScale: ScaleTime<number, number, never>;
  yScale: ScaleLinear<number, number, never>;
  width: number;
  height: number;
}

export const ChartGrid: React.FC<ChartGridProps> = ({
  xScale,
  yScale,
  width,
  height
}) => {
  return (
    <>
      <GridRows
        scale={yScale}
        width={width}
        stroke="hsl(var(--border))"
        strokeOpacity={0.3}
      />
      <GridColumns
        scale={xScale}
        height={height}
        stroke="hsl(var(--border))"
        strokeOpacity={0.3}
      />
    </>
  );
}; 