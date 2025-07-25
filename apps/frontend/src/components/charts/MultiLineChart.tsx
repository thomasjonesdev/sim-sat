import React from 'react';
import { Group } from '@visx/group';
import { useChartDimensions } from './hooks/useChartDimensions';
import { useChartScales, DataPoint } from './hooks/useChartScales';
import { ChartContainer } from './ChartContainer';
import { ChartGrid } from './ChartGrid';
import { ChartLine } from './ChartLine';
import { TimeAxis, LeftAxis } from './ChartAxis';
import { ChartLegend, LegendItem } from './ChartLegend';

export interface LineConfig {
  key: string;
  name: string;
  color: string;
}

interface MultiLineChartProps {
  data: DataPoint[];
  lines: LineConfig[];
  width?: number | string;
  height?: number;
  margin?: { top: number; right: number; bottom: number; left: number };
  yAxisLabel?: string;
  showLegend?: boolean;
  className?: string;
  title?: string;
}

export const MultiLineChart: React.FC<MultiLineChartProps> = ({
  data,
  lines,
  width = "100%",
  height = 200,
  margin = { top: 20, right: 20, bottom: 40, left: 60 },
  yAxisLabel,
  showLegend = true,
  className = ''
}) => {
  const dimensions = useChartDimensions({ width, height, margin });
  const { xScale, yScale } = useChartScales({
    data,
    keys: lines.map(line => line.key),
    innerWidth: dimensions.innerWidth,
    innerHeight: dimensions.innerHeight
  });

  const hasData = data.length > 0 && xScale !== null && yScale !== null;
  
  const legendItems: LegendItem[] = lines.map(line => ({
    name: line.name,
    color: line.color
  }));

  return (
    <>
      <ChartContainer
        dimensions={dimensions}
        height={height}
        className={className}
        hasData={hasData}
      >
        {hasData && xScale && yScale && (
          <Group left={margin.left} top={margin.top}>
            <ChartGrid 
              xScale={xScale} 
              yScale={yScale} 
              width={dimensions.innerWidth} 
              height={dimensions.innerHeight} 
            />
            
            {lines.map(line => (
              <ChartLine
                key={line.key}
                data={data}
                dataKey={line.key}
                xScale={xScale}
                yScale={yScale}
                color={line.color}
              />
            ))}
            
            <LeftAxis
              scale={yScale}
              label={yAxisLabel}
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