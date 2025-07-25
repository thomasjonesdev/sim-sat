import React, { useMemo } from 'react';
import { LinePath } from '@visx/shape';
import { scaleLinear } from '@visx/scale';
import { curveMonotoneX } from '@visx/curve';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  strokeWidth?: number;
  maxPoints?: number;
  className?: string;
}

export const Sparkline: React.FC<SparklineProps> = ({
  data,
  width = 120,
  height = 30,
  color = '#a4d4a2',
  strokeWidth = 2,
  maxPoints = 500,
  className = ''
}) => {
  // Process and scale data
  const { pathData, hasData } = useMemo(() => {
    const limitedData = data.slice(-maxPoints);
    
    if (limitedData.length < 2) {
      return { pathData: [], hasData: false };
    }

    const minValue = Math.min(...limitedData);
    const maxValue = Math.max(...limitedData);
    const range = maxValue - minValue || 1; // Avoid division by zero

    const xScale = scaleLinear({
      domain: [0, limitedData.length - 1],
      range: [0, width],
    });

    const yScale = scaleLinear({
      domain: [minValue - range * 0.1, maxValue + range * 0.1], // Add 10% padding
      range: [height, 0], // Flip y-axis (SVG coordinates)
    });

    const pathData = limitedData.map((value, index) => ({
      x: xScale(index),
      y: yScale(value),
    }));

    return { pathData, hasData: true };
  }, [data, maxPoints, width, height]);

  return (
    <svg width={width} height={height} className={className}>
      {hasData ? (
        <LinePath
          data={pathData}
          x={(d) => d.x}
          y={(d) => d.y}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          curve={curveMonotoneX}
          style={{
            vectorEffect: 'non-scaling-stroke',
          }}
        />
      ) : (
        <rect
          width={width}
          height={height}
          fill="transparent"
        />
      )}
    </svg>
  );
}; 