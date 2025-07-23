import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { VisxSparkline } from '../charts/Sparkline';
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
  failures: Set<string>;
}

const LiveTelemetryPanelComponent: React.FC<LiveTelemetryPanelProps> = ({ satellite, failures }) => {
  const [history, setHistory] = useState<TelemetryHistory[]>([]);
  const [isRecording, setIsRecording] = useState(true);
  const [maxPoints] = useState(100);
  const historyRef = useRef<TelemetryHistory[]>([]);

  // Update history when satellite data changes
  useEffect(() => {
    if (!satellite || !isRecording) return;

    // Throttle updates to prevent excessive re-renders
    const lastUpdate = historyRef.current[historyRef.current.length - 1];
    const currentTime = Date.now();
    
    // Setting minimum update rate to 10ms
    if (lastUpdate && currentTime - lastUpdate.timestamp < 10) {
      return;
    }

    const newDataPoint: TelemetryHistory = {
      timestamp: currentTime,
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

    // Only update if the data has actually changed significantly
    if (lastUpdate) {
      const hasSignificantChange = Math.abs(newDataPoint.battery - lastUpdate.battery) > 0.1 ||
        Math.abs(newDataPoint.solar - lastUpdate.solar) > 1 ||
        Math.abs(newDataPoint.voltage - lastUpdate.voltage) > 0.1 ||
        Math.abs(newDataPoint.coreTemp - lastUpdate.coreTemp) > 0.1 ||
        Math.abs(newDataPoint.signal - lastUpdate.signal) > 1 ||
        Math.abs(newDataPoint.altitude - lastUpdate.altitude) > 1;
      
      if (!hasSignificantChange) {
        return;
      }
    }

    setHistory(prev => {
      const newHistory = [...prev, newDataPoint];
      if (newHistory.length > maxPoints) {
        newHistory.shift();
      }
      historyRef.current = newHistory;
      return newHistory;
    });
  }, [satellite?.name, satellite?.telemetry, satellite?.position, satellite?.velocity, isRecording, maxPoints]);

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

  const getSparklineColor = (systemType: 'power' | 'thermal' | 'comm' | 'attitude' | 'orbital', telemetryKey?: keyof TelemetryHistory): string => {
    const nominalColor = '#a4d4a2';
    const errorColor = '#683536';
    
    // Check if the corresponding system has a failure
    const hasSystemFailure = failures.has(systemType);
    
    // For power system, also check if values are degrading
    if (systemType === 'power' && telemetryKey) {
      const currentValue = getCurrentValue(telemetryKey);
      
      if (telemetryKey === 'battery' && currentValue < 50) {
        return errorColor;
      }
      if (telemetryKey === 'solar' && currentValue < 100) {
        return errorColor;
      }
      if (telemetryKey === 'voltage' && currentValue < 26) {
        return errorColor;
      }
    }
    
    // For thermal system, check for overheating
    if (systemType === 'thermal' && telemetryKey) {
      const currentValue = getCurrentValue(telemetryKey);
      
      if (telemetryKey === 'coreTemp' && currentValue > 45) {
        return errorColor;
      }
      if (telemetryKey === 'solarTemp' && currentValue > 60) {
        return errorColor;
      }
      if (telemetryKey === 'batteryTemp' && currentValue > 40) {
        return errorColor;
      }
    }
    
    // For comm system, check for poor signal
    if (systemType === 'comm' && telemetryKey) {
      const currentValue = getCurrentValue(telemetryKey);
      
      if (telemetryKey === 'signal' && currentValue < 70) {
        return errorColor;
      }
      if (telemetryKey === 'dataRate' && currentValue < 1000) {
        return errorColor;
      }
    }
    
    // For attitude and orbital systems, check if any critical system has failed
    if (systemType === 'attitude' || systemType === 'orbital') {
      // Show error color if any critical system (power/comm) has failed, as they affect attitude/orbital
      const hasCriticalFailure = failures.has('power') || failures.has('comm');
      return hasCriticalFailure ? errorColor : nominalColor;
    }
    
    return hasSystemFailure ? errorColor : nominalColor;
  };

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
      {/* Header */}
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
              color={getSparklineColor('power', 'battery')}
              lineWidth={1}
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
              color={getSparklineColor('power', 'solar')}
              lineWidth={1}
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
              color={getSparklineColor('power', 'voltage')}
              lineWidth={1}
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
              color={getSparklineColor('thermal', 'coreTemp')}
              lineWidth={1}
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
              color={getSparklineColor('thermal', 'solarTemp')}
              lineWidth={1}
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
              color={getSparklineColor('thermal', 'batteryTemp')}
              lineWidth={1}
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
                color={getSparklineColor('comm', 'signal')}
                lineWidth={1}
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
              color={getSparklineColor('comm', 'dataRate')}
              lineWidth={1}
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
              color={getSparklineColor('attitude', 'roll')}
              lineWidth={1}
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
              color={getSparklineColor('attitude', 'pitch')}
              lineWidth={1}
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
              color={getSparklineColor('attitude', 'yaw')}
              lineWidth={1}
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
              color={getSparklineColor('orbital', 'altitude')}
              lineWidth={1}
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
              color={getSparklineColor('orbital', 'velocity')}
              lineWidth={1}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export const LiveTelemetryPanel = React.memo(LiveTelemetryPanelComponent); 