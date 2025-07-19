import React, { useMemo } from 'react';
import { Group } from '@visx/group';
import { LinePath } from '@visx/shape';
import { scaleLinear, scaleTime } from '@visx/scale';
import { curveMonotoneX } from '@visx/curve';
import { AxisBottom, AxisLeft } from '@visx/axis';
import { GridRows, GridColumns } from '@visx/grid';
import { LegendOrdinal } from '@visx/legend';
import { scaleOrdinal } from '@visx/scale';

export interface DataPoint {
  timestamp: string;
  [key: string]: number | string;
}

export interface LineConfig {
  key: string;
  name: string;
  color: string;
}

interface VisxMultiLineChartProps {
  data: DataPoint[];
  lines: LineConfig[];
  width?: number | string;
  height?: number;
  margin?: { top: number; right: number; bottom: number; left: number };
  title?: string;
  yAxisLabel?: string;
  showLegend?: boolean;
  className?: string;
}

export const VisxMultiLineChart: React.FC<VisxMultiLineChartProps> = ({
  data,
  lines,
  width = "100%",
  height = 200,
  margin = { top: 20, right: 20, bottom: 40, left: 60 },
  title,
  yAxisLabel,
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
  const { xScale, yScale, lineData, legendScale } = useMemo(() => {
    if (data.length === 0) {
      return { xScale: null, yScale: null, lineData: [], legendScale: null };
    }

    // Parse timestamps and find min/max dates
    const timestamps = data.map(d => new Date(d.timestamp));
    const xScale = scaleTime({
      domain: [Math.min(...timestamps.map(d => d.getTime())), Math.max(...timestamps.map(d => d.getTime()))],
      range: [0, innerWidth],
    });

    // Find global min/max values across all lines
    const allValues = data.flatMap(d => 
      lines.map(line => (d[line.key] as number) || 0)
    );
    const minValue = Math.min(...allValues);
    const maxValue = Math.max(...allValues);
    const range = maxValue - minValue || 1;

    const yScale = scaleLinear({
      domain: [minValue - range * 0.1, maxValue + range * 0.1],
      range: [innerHeight, 0],
    });

    // Process line data
    const lineData = lines.map(line => ({
      ...line,
      data: data.map(d => ({
        x: xScale(new Date(d.timestamp)),
        y: yScale((d[line.key] as number) || 0),
      })),
    }));

    // Legend scale
    const legendScale = scaleOrdinal({
      domain: lines.map(line => line.name),
      range: lines.map(line => line.color),
    });

    return { xScale, yScale, lineData, legendScale };
  }, [data, lines, innerWidth, innerHeight]);

  if (!xScale || !yScale || data.length === 0) {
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
          {/* Grid */}
          <GridRows
            scale={yScale}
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
          
          {/* Lines */}
          {lineData.map(line => (
            <LinePath
              key={line.key}
              data={line.data}
              x={d => d.x}
              y={d => d.y}
              stroke={line.color}
              strokeWidth={1}
              fill="none"
              curve={curveMonotoneX}
              style={{
                vectorEffect: 'non-scaling-stroke',
              }}
            />
          ))}
          
          {/* Axes */}
          <AxisLeft
            scale={yScale}
            stroke="hsl(var(--border))"
            tickStroke="hsl(var(--border))"
            tickLabelProps={{
              fill: 'hsl(var(--muted-foreground))',
              fontSize: 8,
              textAnchor: 'end',
              dy: '0.33em',
            }}
            label={yAxisLabel}
            labelProps={{
              fill: 'hsl(var(--muted-foreground))',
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