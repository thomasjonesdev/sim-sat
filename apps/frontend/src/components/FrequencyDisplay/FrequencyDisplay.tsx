import React from 'react';
import { MetricCard } from './MetricCard';
import { MetricRow } from './MetricRow';

export interface FrequencyData {
  actualFreq: number;
  dataPoints: number;
  simTime: string;
}

interface FrequencyDisplayProps {
  frequencyData: FrequencyData;
  title?: string;
  showStatusIndicator?: boolean;
  className?: string;
}

export const FrequencyDisplay: React.FC<FrequencyDisplayProps> = ({ 
  frequencyData, 
  title = 'System Telemetry',
  showStatusIndicator = true,
  className = ''
}) => {
  return (
    <MetricCard
      title={title}
      showStatusIndicator={showStatusIndicator}
      className={className}
    >
      <MetricRow
        label="FREQ RATE"
        value={frequencyData.actualFreq}
        unit="Hz"
      />
      
      <MetricRow
        label="DATA PTS"
        value={frequencyData.dataPoints}
      />
      
      <MetricRow
        label="SIM TIME"
        value={frequencyData.simTime}
      />
    </MetricCard>
  );
}; 