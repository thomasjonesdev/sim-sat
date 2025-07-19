import React, { useMemo } from 'react';
import { Group } from '@visx/group';
import { LinePath } from '@visx/shape';
import { scaleLinear, scaleTime } from '@visx/scale';
import { curveMonotoneX } from '@visx/curve';
import { AxisBottom, AxisLeft, AxisRight } from '@visx/axis';
import { GridRows, GridColumns } from '@visx/grid';
import { LegendOrdinal } from '@visx/legend';
import { scaleOrdinal } from '@visx/scale';

export interface DataPoint {
  timestamp: string;
  [key: string]: number | string;
}

export interface AxisConfig {
  key: string;
  name: string;
  color: string;
  label?: string;
}

interface VisxDualAxisChartProps {
  data: DataPoint[];
  leftAxis: AxisConfig;
  rightAxis: AxisConfig;
  width?: number | string;
  height?: number;
  margin?: { top: number; right: number; bottom: number; left: number };
  title?: string;
  showLegend?: boolean;
  className?: string;
}

export const VisxDualAxisChart: React.FC<VisxDualAxisChartProps> = ({
  data,
  leftAxis,
  rightAxis,
  width = "100%",
  height = 200,
  margin = { top: 20, right: 60, bottom: 40, left: 60 },
  title,
  showLegend = true,
  className = ''
}) => {
  // Handle responsive width
  const chartWidth = typeof width === 'string' ? 500 : width; // fallback for calculations
  const isResponsive = typeof width === 'string';
  
  // Calculate inner dimensions
  const innerWidth = chartWidth - margin.left - margin.right;
  const innerHeight = height - margin.bottom - margin.top;

  // Create scales and processed data
  const { xScale, leftYScale, rightYScale, leftLineData, rightLineData, legendScale } = useMemo(() => {
    if (data.length === 0) {
      return { 
        xScale: null, 
        leftYScale: null, 
        rightYScale: null, 
        leftLineData: [], 
        rightLineData: [], 
        legendScale: null 
      };
    }

    // Parse timestamps and find min/max dates
    const timestamps = data.map(d => new Date(d.timestamp));
    const xScale = scaleTime({
      domain: [Math.min(...timestamps.map(d => d.getTime())), Math.max(...timestamps.map(d => d.getTime()))],
      range: [0, innerWidth],
    });

    // Left axis scale
    const leftValues = data.map(d => (d[leftAxis.key] as number) || 0);
    const leftMin = Math.min(...leftValues);
    const leftMax = Math.max(...leftValues);
    const leftRange = leftMax - leftMin || 1;

    const leftYScale = scaleLinear({
      domain: [leftMin - leftRange * 0.1, leftMax + leftRange * 0.1],
      range: [innerHeight, 0],
    });

    // Right axis scale
    const rightValues = data.map(d => (d[rightAxis.key] as number) || 0);
    const rightMin = Math.min(...rightValues);
    const rightMax = Math.max(...rightValues);
    const rightRange = rightMax - rightMin || 1;

    const rightYScale = scaleLinear({
      domain: [rightMin - rightRange * 0.1, rightMax + rightRange * 0.1],
      range: [innerHeight, 0],
    });

    // Process line data
    const leftLineData = data.map(d => ({
      x: xScale(new Date(d.timestamp)),
      y: leftYScale((d[leftAxis.key] as number) || 0),
    }));

    const rightLineData = data.map(d => ({
      x: xScale(new Date(d.timestamp)),
      y: rightYScale((d[rightAxis.key] as number) || 0),
    }));

    // Legend scale
    const legendScale = scaleOrdinal({
      domain: [leftAxis.name, rightAxis.name],
      range: [leftAxis.color, rightAxis.color],
    });

    return { xScale, leftYScale, rightYScale, leftLineData, rightLineData, legendScale };
  }, [data, leftAxis, rightAxis, innerWidth, innerHeight]);

  if (!xScale || !leftYScale || !rightYScale || data.length === 0) {
    return (
      <div className={`flex items-center justify-center ${className}`} style={{ width: isResponsive ? '100%' : chartWidth, height }}>
        <div className="text-muted-foreground text-sm">No data available</div>
      </div>
    );
  }

  return (
    <div className={className} style={{ width: isResponsive ? '100%' : chartWidth }}>
      {/* {title && (
        <div className="text-sm font-medium text-foreground mb-2 text-center">
          {title}
        </div>
      )} */}
      
      <svg 
        width={isResponsive ? "100%" : chartWidth} 
        height={height}
        viewBox={isResponsive ? `0 0 ${chartWidth} ${height}` : undefined}
        style={isResponsive ? { maxWidth: '100%', height: 'auto' } : undefined}
      >
        <Group left={margin.left} top={margin.top}>
          {/* Grid (based on left scale) */}
          <GridRows
            scale={leftYScale}
            width={innerWidth}
            stroke="hsl(var(--border))"
            strokeOpacity={0.3}
          />
          <GridColumns
            scale={xScale}
            height={innerHeight}
            stroke="hsl(var(--border))"
            strokeOpacity={0.3}
          />
          
          {/* Left line */}
          <LinePath
            data={leftLineData}
            x={d => d.x}
            y={d => d.y}
            stroke={leftAxis.color}
            strokeWidth={2}
            fill="none"
            curve={curveMonotoneX}
            style={{
              vectorEffect: 'non-scaling-stroke',
            }}
          />
          
          {/* Right line */}
          <LinePath
            data={rightLineData}
            x={d => d.x}
            y={d => d.y}
            stroke={rightAxis.color}
            strokeWidth={2}
            fill="none"
            curve={curveMonotoneX}
            style={{
              vectorEffect: 'non-scaling-stroke',
            }}
          />
          
          {/* Axes */}
          <AxisLeft
            scale={leftYScale}
            stroke="hsl(var(--border))"
            tickStroke="hsl(var(--border))"
            tickLabelProps={{
              fill: leftAxis.color,
              fontSize: 8,
              textAnchor: 'end',
              dy: '0.33em',
            }}
            label={leftAxis.label}
            labelProps={{
              fill: leftAxis.color,
              fontSize: 8,
              textAnchor: 'middle',
            }}
          />
          
          <AxisRight
            scale={rightYScale}
            left={innerWidth}
            stroke="hsl(var(--border))"
            tickStroke="hsl(var(--border))"
            tickLabelProps={{
              fill: rightAxis.color,
              fontSize: 8,
              textAnchor: 'start',
              dy: '0.33em',
            }}
            label={rightAxis.label}
            labelProps={{
              fill: rightAxis.color,
              fontSize: 8,
              textAnchor: 'middle',
            }}
          />
          
          <AxisBottom
            top={innerHeight}
            scale={xScale}
            stroke="hsl(var(--border))"
            tickStroke="hsl(var(--border))"
            tickLabelProps={{
              fill: 'hsl(var(--muted-foreground))',
              fontSize: 8,
              textAnchor: 'middle',
            }}
            numTicks={6}
            tickFormat={(value) => {
              const date = value instanceof Date ? value : new Date(value.valueOf());
              return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }}
          />
        </Group>
      </svg>
      
      {/* Legend */}
      {showLegend && legendScale && (
        <div className="flex justify-center mt-2">
          <LegendOrdinal scale={legendScale} direction="row" itemMargin="0 15px 0 0">
            {(labels) => (
              <div className="flex items-center space-x-4">
                {labels.map((label, i) => (
                  <div key={`legend-${i}`} className="flex items-center space-x-1">
                    <div
                      className="w-3 h-0.5"
                      style={{ backgroundColor: label.value }}
                    />
                    <span className="text-xs text-muted-foreground">{label.text}</span>
                  </div>
                ))}
              </div>
            )}
          </LegendOrdinal>
        </div>
      )}
    </div>
  );
}; 