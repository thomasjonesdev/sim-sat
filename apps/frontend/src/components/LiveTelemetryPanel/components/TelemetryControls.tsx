import React from 'react';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash
} from '@tabler/icons-react';

interface TelemetryControlsProps {
  satelliteName: string;
  dataPointsCount: number;
  isRecording: boolean;
  onToggleRecording: () => void;
  onClearHistory: () => void;
}

export const TelemetryControls: React.FC<TelemetryControlsProps> = ({
  satelliteName,
  dataPointsCount,
  isRecording,
  onToggleRecording,
  onClearHistory
}) => {
  return (
    <Card>
      <CardHeader className="p-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-foreground flex items-center">
            <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
            TELEMETRY CONTROLS
          </CardTitle>
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleRecording}
              className="h-6 w-6 p-0"
              aria-label={isRecording ? 'Pause recording' : 'Start recording'}
            >
              {isRecording ? (
                <IconPlayerPause size={12} />
              ) : (
                <IconPlayerPlay size={12} />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearHistory}
              className="h-6 w-6 p-0"
              aria-label="Clear telemetry history"
            >
              <IconTrash size={12} />
            </Button>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          {satelliteName} • {dataPointsCount} points
        </div>
      </CardHeader>
    </Card>
  );
}; 