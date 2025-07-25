import React from 'react';
import { Sparkline } from '../../charts';

interface TelemetryMetricProps {
  label: string;
  value: string;
  data: number[];
  color: string;
  sparklineWidth?: number;
  sparklineHeight?: number;
  className?: string;
}

export const TelemetryMetric: React.FC<TelemetryMetricProps> = ({
  label,
  value,
  data,
  color,
  sparklineWidth = 120,
  sparklineHeight = 30,
  className = ''
}) => {
  return (
    <div className={`flex items-center justify-between ${className}`}>
      <div>
        <div className="text-lg font-bold text-foreground">
          {value}
        </div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
      <Sparkline
        data={data}
        width={sparklineWidth}
        height={sparklineHeight}
        color={color}
        strokeWidth={1}
      />
    </div>
  );
}; 