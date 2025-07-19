import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { VisxSparkline } from './VisxSparkline';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';
import { 
  IconBattery, 
  IconThermometer, 
  IconWifi, 
  IconActivity,
  IconRocket,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash
} from '@tabler/icons-react';

interface TelemetryHistory {
  timestamp: number;
  battery: number;
  solar: number;
  voltage: number;
  coreTemp: number;
  solarTemp: number;
  batteryTemp: number;
  signal: number;
  dataRate: number;
  roll: number;
  pitch: number;
  yaw: number;
  altitude: number;
  velocity: number;
}

interface LiveTelemetryPanelProps {
  satellite: SatelliteData | null;
}

export const LiveTelemetryPanel: React.FC<LiveTelemetryPanelProps> = ({ satellite }) => {
  const [history, setHistory] = useState<TelemetryHistory[]>([]);
  const [isRecording, setIsRecording] = useState(true);
  const [maxPoints] = useState(100);
  const historyRef = useRef<TelemetryHistory[]>([]);

  // Update history when satellite data changes
  useEffect(() => {
    if (!satellite || !isRecording) return;

    const newDataPoint: TelemetryHistory = {
      timestamp: Date.now(),
      battery: satellite.telemetry?.power?.battery ?? 0,
      solar: satellite.telemetry?.power?.solar ?? 0,
      voltage: satellite.telemetry?.power?.voltage ?? 0,
      coreTemp: satellite.telemetry?.thermal?.core ?? 0,
      solarTemp: satellite.telemetry?.thermal?.solar ?? 0,
      batteryTemp: satellite.telemetry?.thermal?.battery ?? 0,
      signal: satellite.telemetry?.communications?.signal ?? 0,
      dataRate: satellite.telemetry?.communications?.dataRate ?? 0,
      roll: satellite.telemetry?.attitude?.roll ?? 0,
      pitch: satellite.telemetry?.attitude?.pitch ?? 0,
      yaw: satellite.telemetry?.attitude?.yaw ?? 0,
      altitude: (satellite.position?.alt ?? 0) * EARTH_RADIUS_KM,
      velocity: satellite.velocity?.magnitude ?? 0
    };

    setHistory(prev => {
      const newHistory = [...prev, newDataPoint];
      if (newHistory.length > maxPoints) {
        newHistory.shift();
      }
      historyRef.current = newHistory;
      return newHistory;
    });
  }, [satellite, isRecording, maxPoints]);

  const toggleRecording = () => {
    setIsRecording(!isRecording);
  };

  const clearHistory = () => {
    setHistory([]);
    historyRef.current = [];
  };

  const getDataArray = (key: keyof TelemetryHistory) => {
    return history.map(h => h[key] as number);
  };

  const getCurrentValue = (key: keyof TelemetryHistory) => {
    const data = getDataArray(key);
    return data[data.length - 1] ?? 0;
  };

  const getStatusColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return 'hsl(var(--primary))';
    if (value >= thresholds.warning) return '#f59e0b';
    return '#ef4444';
  };

  if (!satellite) {
    return (
      <div className="p-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              🛰️ LIVE TELEMETRY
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
    <div className="p-4 space-y-4">
      {/* Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-foreground flex items-center">
              <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
              🛰️ LIVE TELEMETRY
            </CardTitle>
            <div className="flex items-center space-x-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleRecording}
                className="h-6 w-6 p-0"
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
                onClick={clearHistory}
                className="h-6 w-6 p-0"
              >
                <IconTrash size={12} />
              </Button>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            {satellite.name} • {history.length} points
          </div>
        </CardHeader>
      </Card>

      {/* Power System */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-foreground flex items-center">
            <IconBattery size={14} className="mr-2" />
            POWER SYSTEM
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('battery').toFixed(1)}%
              </div>
              <div className="text-xs text-muted-foreground">Battery</div>
            </div>
            <VisxSparkline
              data={getDataArray('battery')}
              width={120}
              height={30}
              color={getStatusColor(getCurrentValue('battery'), { good: 50, warning: 20 })}
              lineWidth={2}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('solar').toFixed(0)}W
              </div>
              <div className="text-xs text-muted-foreground">Solar</div>
            </div>
            <VisxSparkline
              data={getDataArray('solar')}
              width={120}
              height={30}
              color="#f59e0b"
              lineWidth={2}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('voltage').toFixed(1)}V
              </div>
              <div className="text-xs text-muted-foreground">Voltage</div>
            </div>
            <VisxSparkline
              data={getDataArray('voltage')}
              width={120}
              height={30}
              color="#10b981"
              lineWidth={2}
            />
          </div>
        </CardContent>
      </Card>

      {/* Thermal System */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-foreground flex items-center">
            <IconThermometer size={14} className="mr-2" />
            THERMAL SYSTEM
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('coreTemp').toFixed(1)}°C
              </div>
              <div className="text-xs text-muted-foreground">Core</div>
            </div>
            <VisxSparkline
              data={getDataArray('coreTemp')}
              width={120}
              height={30}
              color="#ef4444"
              lineWidth={2}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('solarTemp').toFixed(1)}°C
              </div>
              <div className="text-xs text-muted-foreground">Solar</div>
            </div>
            <VisxSparkline
              data={getDataArray('solarTemp')}
              width={120}
              height={30}
              color="#f59e0b"
              lineWidth={2}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('batteryTemp').toFixed(1)}°C
              </div>
              <div className="text-xs text-muted-foreground">Battery</div>
            </div>
            <VisxSparkline
              data={getDataArray('batteryTemp')}
              width={120}
              height={30}
              color="#3b82f6"
              lineWidth={2}
            />
          </div>
        </CardContent>
      </Card>

      {/* Communications */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-foreground flex items-center">
            <IconWifi size={14} className="mr-2" />
            COMMUNICATIONS
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
                          <div>
                <div className="text-lg font-bold text-foreground">
                  {getCurrentValue('signal').toFixed(0)}%
                </div>
                <div className="text-xs text-muted-foreground">Signal</div>
              </div>
              <VisxSparkline
                data={getDataArray('signal')}
                width={120}
                height={30}
                color={getStatusColor(getCurrentValue('signal'), { good: 70, warning: 30 })}
                lineWidth={2}
              />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {(getCurrentValue('dataRate') / 1000).toFixed(1)}k
              </div>
              <div className="text-xs text-muted-foreground">Data Rate</div>
            </div>
            <VisxSparkline
              data={getDataArray('dataRate')}
              width={120}
              height={30}
              color="#8b5cf6"
              lineWidth={2}
            />
          </div>
        </CardContent>
      </Card>

      {/* Attitude Control */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-foreground flex items-center">
            <IconActivity size={14} className="mr-2" />
            ATTITUDE CONTROL
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('roll').toFixed(1)}°
              </div>
              <div className="text-xs text-muted-foreground">Roll</div>
            </div>
            <VisxSparkline
              data={getDataArray('roll')}
              width={120}
              height={30}
              color="#f97316"
              lineWidth={2}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('pitch').toFixed(1)}°
              </div>
              <div className="text-xs text-muted-foreground">Pitch</div>
            </div>
            <VisxSparkline
              data={getDataArray('pitch')}
              width={120}
              height={30}
              color="#06b6d4"
              lineWidth={2}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('yaw').toFixed(1)}°
              </div>
              <div className="text-xs text-muted-foreground">Yaw</div>
            </div>
            <VisxSparkline
              data={getDataArray('yaw')}
              width={120}
              height={30}
              color="#84cc16"
              lineWidth={2}
            />
          </div>
        </CardContent>
      </Card>

      {/* Orbital Mechanics */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-foreground flex items-center">
            <IconRocket size={14} className="mr-2" />
            ORBITAL MECHANICS
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {getCurrentValue('altitude').toFixed(0)}km
              </div>
              <div className="text-xs text-muted-foreground">Altitude</div>
            </div>
            <VisxSparkline
              data={getDataArray('altitude')}
              width={120}
              height={30}
              color="#ec4899"
              lineWidth={2}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-foreground">
                {(getCurrentValue('velocity') / 1000).toFixed(1)}km/s
              </div>
              <div className="text-xs text-muted-foreground">Velocity</div>
            </div>
            <VisxSparkline
              data={getDataArray('velocity')}
              width={120}
              height={30}
              color="#f59e0b"
              lineWidth={2}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 