import React from 'react';

interface FrequencyDisplayProps {
  frequencyData: {
    actualFreq: number;
    dataPoints: number;
    simTime: string;
  };
}

export const FrequencyDisplay: React.FC<FrequencyDisplayProps> = ({ frequencyData }) => {
  return (
    <div className="frequency-display">
      <div>Telemetry Rate: <span>{frequencyData.actualFreq}</span> Hz</div>
      <div>Data Points: <span>{frequencyData.dataPoints}</span></div>
      <div>Simulation Time: <span>{frequencyData.simTime}</span></div>
    </div>
  );
}; 