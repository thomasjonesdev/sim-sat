import React from 'react';
import { ChartDimensions } from './hooks/useChartDimensions';

interface ChartContainerProps {
  dimensions: ChartDimensions;
  height: number;
  className?: string;
  hasData: boolean;
  children: React.ReactNode;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  dimensions,
  height,
  className = '',
  hasData,
  children
}) => {
  if (!hasData) {
    return (
      <div 
        className={`flex items-center justify-center ${className}`} 
        style={{ 
          width: dimensions.isResponsive ? '100%' : dimensions.chartWidth, 
          height 
        }}
      >
        <div className="text-muted-foreground text-sm">No data available</div>
      </div>
    );
  }

  return (
    <div 
      className={className} 
      style={{ width: dimensions.isResponsive ? '100%' : dimensions.chartWidth }}
    >
      <svg 
        width={dimensions.isResponsive ? "100%" : dimensions.chartWidth} 
        height={height}
        viewBox={dimensions.isResponsive ? `0 0 ${dimensions.chartWidth} ${height}` : undefined}
        style={dimensions.isResponsive ? { maxWidth: '100%', height: 'auto' } : undefined}
      >
        {children}
      </svg>
    </div>
  );
}; 