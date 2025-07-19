import React, { useMemo } from 'react';
import { LinePath } from '@visx/shape';
import { scaleLinear } from '@visx/scale';
import { curveMonotoneX } from '@visx/curve';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  lineWidth?: number;
  maxPoints?: number;
  className?: string;
}

export const VisxSparkline: React.FC<SparklineProps> = ({
  data,
  width = 120,
  height = 30,
  color = '#3b82f6',
  lineWidth = 2,
  maxPoints = 500,
  className = ''
}) => {
  // Limit data points for performance
  const limitedData = useMemo(() => {
    return data.slice(-maxPoints);
  }, [data, maxPoints]);

  // Create scales
  const { xScale, yScale } = useMemo(() => {
    if (limitedData.length < 2) {
      return { xScale: null, yScale: null };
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

    return { xScale, yScale };
  }, [limitedData, width, height]);

  // Create path data
  const pathData = useMemo(() => {
    if (!xScale || !yScale || limitedData.length < 2) {
      return [];
    }

    return limitedData.map((value, index) => ({
      x: xScale(index),
      y: yScale(value),
    }));
  }, [limitedData, xScale, yScale]);

  if (limitedData.length < 2 || !xScale || !yScale) {
    return (
      <svg width={width} height={height} className={className}>
        <rect
          width={width}
          height={height}
          fill="transparent"
        />
      </svg>
    );
  }

  return (
    <svg width={width} height={height} className={className}>
      <LinePath
        data={pathData}
        x={(d) => d.x}
        y={(d) => d.y}
        stroke={color}
        strokeWidth={lineWidth}
        fill="none"
        curve={curveMonotoneX}
        style={{
          vectorEffect: 'non-scaling-stroke', // Maintains consistent line width
        }}
      />
    </svg>
  );
}; 