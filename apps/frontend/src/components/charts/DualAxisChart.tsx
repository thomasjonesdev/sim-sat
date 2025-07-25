import React from 'react';
import { Group } from '@visx/group';
import { useChartDimensions } from './hooks/useChartDimensions';
import { useDualAxisScales, DataPoint } from './hooks/useChartScales';
import { ChartContainer } from './ChartContainer';
import { ChartGrid } from './ChartGrid';
import { ChartLine } from './ChartLine';
import { TimeAxis, LeftAxis, RightAxis } from './ChartAxis';
import { ChartLegend, LegendItem } from './ChartLegend';

export interface AxisConfig {
  key: string;
  name: string;
  color: string;
  label?: string;
}

interface DualAxisChartProps {
  data: DataPoint[];
  leftAxis: AxisConfig;
  rightAxis: AxisConfig;
  width?: number | string;
  height?: number;
  margin?: { top: number; right: number; bottom: number; left: number };
  showLegend?: boolean;
  className?: string;
  title?: string;
}

export const DualAxisChart: React.FC<DualAxisChartProps> = ({
  data,
  leftAxis,
  rightAxis,
  width = "100%",
  height = 200,
  margin = { top: 20, right: 60, bottom: 40, left: 60 },
  showLegend = true,
  className = ''
}) => {
  const dimensions = useChartDimensions({ width, height, margin });
  const { xScale, leftYScale, rightYScale } = useDualAxisScales({
    data,
    leftKey: leftAxis.key,
    rightKey: rightAxis.key,
    innerWidth: dimensions.innerWidth,
    innerHeight: dimensions.innerHeight
  });

  const hasData = data.length > 0 && xScale !== null && leftYScale !== null && rightYScale !== null;
  
  const legendItems: LegendItem[] = [
    { name: leftAxis.name, color: leftAxis.color },
    { name: rightAxis.name, color: rightAxis.color }
  ];

  return (
    <>
      <ChartContainer
        dimensions={dimensions}
        height={height}
        className={className}
        hasData={hasData}
      >
        {hasData && xScale && leftYScale && rightYScale && (
          <Group left={margin.left} top={margin.top}>
            <ChartGrid 
              xScale={xScale} 
              yScale={leftYScale} 
              width={dimensions.innerWidth} 
              height={dimensions.innerHeight} 
            />
            
            <ChartLine
              data={data}
              dataKey={leftAxis.key}
              xScale={xScale}
              yScale={leftYScale}
              color={leftAxis.color}
            />
            
            <ChartLine
              data={data}
              dataKey={rightAxis.key}
              xScale={xScale}
              yScale={rightYScale}
              color={rightAxis.color}
            />
            
            <LeftAxis
              scale={leftYScale}
              color={leftAxis.color}
              label={leftAxis.label}
            />
            
            <RightAxis
              scale={rightYScale}
              left={dimensions.innerWidth}
              color={rightAxis.color}
              label={rightAxis.label}
            />
            
            <TimeAxis
              scale={xScale}
              top={dimensions.innerHeight}
            />
          </Group>
        )}
      </ChartContainer>
      
      {showLegend && hasData && (
        <ChartLegend items={legendItems} />
      )}
    </>
  );
}; 