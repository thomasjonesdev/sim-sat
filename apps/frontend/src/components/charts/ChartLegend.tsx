import React from 'react';
import { LegendOrdinal } from '@visx/legend';
import { scaleOrdinal } from '@visx/scale';

export interface LegendItem {
  name: string;
  color: string;
}

interface ChartLegendProps {
  items: LegendItem[];
  className?: string;
}

export const ChartLegend: React.FC<ChartLegendProps> = ({
  items,
  className = ''
}) => {
  const legendScale = scaleOrdinal({
    domain: items.map(item => item.name),
    range: items.map(item => item.color),
  });

  return (
    <div className={`flex justify-center mt-2 ${className}`}>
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
  );
}; 