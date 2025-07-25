import React, { useMemo } from 'react';
import { LinePath } from '@visx/shape';
import { curveMonotoneX } from '@visx/curve';
import { ScaleTime, ScaleLinear } from 'd3-scale';
import { DataPoint } from './hooks/useChartScales';

interface ChartLineProps {
  data: DataPoint[];
  dataKey: string;
  xScale: ScaleTime<number, number, never>;
  yScale: ScaleLinear<number, number, never>;
  color: string;
  strokeWidth?: number;
}

export const ChartLine: React.FC<ChartLineProps> = ({
  data,
  dataKey,
  xScale,
  yScale,
  color,
  strokeWidth = 1
}) => {
  const lineData = useMemo(() => {
    return data.map(d => ({
      x: xScale(new Date(d.timestamp)),
      y: yScale((d[dataKey] as number) || 0),
    }));
  }, [data, dataKey, xScale, yScale]);

  return (
    <LinePath
      data={lineData}
      x={d => d.x}
      y={d => d.y}
      stroke={color}
      strokeWidth={strokeWidth}
      fill="none"
      curve={curveMonotoneX}
      style={{
        vectorEffect: 'non-scaling-stroke',
      }}
    />
  );
}; 