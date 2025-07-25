import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { SatelliteData } from '@sim-sat/shared';

// Custom hooks
import { useTelemetryHistory } from './hooks/useTelemetryHistory';
import { useSystemHealth } from './hooks/useSystemHealth';

// Components
import { TelemetryControls } from './components/TelemetryControls';
import { TelemetrySystemCard } from './components/TelemetrySystemCard';
import { TelemetryMetric } from './components/TelemetryMetric';

// Configuration
import { telemetrySystemsConfig, defaultTelemetryOptions } from './config/telemetryConfig';

interface LiveTelemetryPanelProps {
  satellite: SatelliteData | null;
  failures: Set<string>;
}

const LiveTelemetryPanelComponent: React.FC<LiveTelemetryPanelProps> = ({ 
  satellite, 
  failures 
}) => {
  const {
    history,
    isRecording,
    toggleRecording,
    clearHistory,
    getDataArray,
    getCurrentValue
  } = useTelemetryHistory(satellite, {
    maxPoints: defaultTelemetryOptions.maxPoints,
    throttleMs: defaultTelemetryOptions.throttleMs
  });

  const { getSystemColor } = useSystemHealth(failures, getCurrentValue);

  if (!satellite) {
    return (
      <div className="p-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              TELEMETRY
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center text-muted-foreground">
              No satellite selected
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-2">
      {/* Telemetry Controls */}
      <TelemetryControls
        satelliteName={satellite.name}
        dataPointsCount={history.length}
        isRecording={isRecording}
        onToggleRecording={toggleRecording}
        onClearHistory={clearHistory}
      />

      {/* Telemetry Systems */}
      {telemetrySystemsConfig.map((systemConfig) => (
        <TelemetrySystemCard
          key={systemConfig.systemType}
          title={systemConfig.title}
          icon={<systemConfig.icon />}
        >
          {systemConfig.metrics.map((metric) => (
            <TelemetryMetric
              key={metric.key}
              label={metric.label}
              value={metric.formatValue(getCurrentValue(metric.key))}
              data={getDataArray(metric.key)}
              color={getSystemColor(systemConfig.systemType, metric.key)}
              sparklineWidth={defaultTelemetryOptions.sparklineWidth}
              sparklineHeight={defaultTelemetryOptions.sparklineHeight}
            />
          ))}
        </TelemetrySystemCard>
      ))}
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export const LiveTelemetryPanel = React.memo(LiveTelemetryPanelComponent); 