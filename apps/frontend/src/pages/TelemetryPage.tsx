import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { VisxMultiLineChart } from '../components/VisxMultiLineChart';
import { VisxDualAxisChart } from '../components/VisxDualAxisChart';
import type { SatelliteData } from '@sim-sat/shared';
import { 
  IconActivity, 
  IconBattery, 
  IconThermometer, 
  IconWifi, 
  IconSatellite,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash
} from '@tabler/icons-react';

interface TelemetryPageProps {
  satellite: SatelliteData | null;
}

interface TelemetryHistory {
  timestamp: string;
  battery: number;
  solar: number;
  voltage: number;
  powerDraw: number;
  coreTemp: number;
  solarTemp: number;
  batteryTemp: number;
  signal: number;
  dataRate: number;
  packetLoss: number;
  roll: number;
  pitch: number;
  yaw: number;
  rate: number;
  altitude: number;
  velocity: number;
}

export const TelemetryPage: React.FC<TelemetryPageProps> = ({ satellite }) => {
  const [history, setHistory] = useState<TelemetryHistory[]>([]);
  const [isRecording, setIsRecording] = useState(true);
  const [maxDataPoints] = useState(1000);
  const historyRef = useRef<TelemetryHistory[]>([]);

  // Update history when satellite data changes
  useEffect(() => {
    if (!satellite || !isRecording) return;

    const newDataPoint: TelemetryHistory = {
      timestamp: new Date().toISOString(),
      battery: satellite.telemetry?.power?.battery ?? 0,
      solar: satellite.telemetry?.power?.solar ?? 0,
      voltage: satellite.telemetry?.power?.voltage ?? 0,
      powerDraw: satellite.telemetry?.power?.draw ?? 0,
      coreTemp: satellite.telemetry?.thermal?.core ?? 0,
      solarTemp: satellite.telemetry?.thermal?.solar ?? 0,
      batteryTemp: satellite.telemetry?.thermal?.battery ?? 0,
      signal: satellite.telemetry?.communications?.signal ?? 0,
      dataRate: satellite.telemetry?.communications?.dataRate ?? 0,
      packetLoss: satellite.telemetry?.communications?.packetLoss ?? 0,
      roll: satellite.telemetry?.attitude?.roll ?? 0,
      pitch: satellite.telemetry?.attitude?.pitch ?? 0,
      yaw: satellite.telemetry?.attitude?.yaw ?? 0,
      rate: satellite.telemetry?.attitude?.rate ?? 0,
      altitude: (satellite.position?.alt ?? 0) * 6371, // Convert to km
      velocity: satellite.velocity?.magnitude ?? 0
    };

    setHistory(prev => {
      const newHistory = [...prev, newDataPoint];
      // Keep only the last maxDataPoints
      if (newHistory.length > maxDataPoints) {
        newHistory.shift();
      }
      historyRef.current = newHistory;
      return newHistory;
    });
  }, [satellite, isRecording, maxDataPoints]);

  const clearHistory = () => {
    setHistory([]);
    historyRef.current = [];
  };

  const toggleRecording = () => {
    setIsRecording(!isRecording);
  };

  // Chart data processing
  const chartData = history.map(h => ({
    timestamp: h.timestamp,
    battery: h.battery,
    solar: h.solar / 10, // Scale solar for dual-axis visibility
    solarRaw: h.solar,
    coreTemp: h.coreTemp,
    solarTemp: h.solarTemp,
    batteryTemp: h.batteryTemp,
    signal: h.signal,
    packetLoss: h.packetLoss * 10, // Scale packet loss for dual-axis visibility
    packetLossRaw: h.packetLoss,
    roll: h.roll,
    pitch: h.pitch,
    yaw: h.yaw
  }));

  if (!satellite) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <IconSatellite size={48} className="text-muted-foreground mx-auto" />
          <div>
            <h2 className="text-lg font-semibold text-foreground">No Satellite Selected</h2>
            <p className="text-sm text-muted-foreground">
              Please select a satellite to view telemetry data
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full p-6 space-y-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Telemetry Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time data visualization for {satellite.name}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="font-mono">
            {history.length} / {maxDataPoints} points
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleRecording}
            className="font-mono"
          >
            {isRecording ? (
              <>
                <IconPlayerPause size={16} className="mr-2" />
                PAUSE
              </>
            ) : (
              <>
                <IconPlayerPlay size={16} className="mr-2" />
                RECORD
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={clearHistory}
            className="font-mono"
          >
            <IconTrash size={16} className="mr-2" />
            CLEAR
          </Button>
        </div>
      </div>

      {/* Current Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <IconBattery size={16} className="mr-2" />
              Power
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{satellite.telemetry?.power?.battery.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground">
              {satellite.telemetry?.power?.solar.toFixed(0)}W Solar
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <IconThermometer size={16} className="mr-2" />
              Temperature
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{satellite.telemetry?.thermal?.core.toFixed(1)}°C</div>
            <div className="text-xs text-muted-foreground">
              Core Temperature
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <IconWifi size={16} className="mr-2" />
              Signal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{satellite.telemetry?.communications?.signal.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground">
              Signal Strength
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <IconActivity size={16} className="mr-2" />
              Attitude
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{satellite.telemetry?.attitude?.rate.toFixed(2)}°/s</div>
            <div className="text-xs text-muted-foreground">
              Rotation Rate
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Power System */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Power System</CardTitle>
          </CardHeader>
          <CardContent>
            <VisxDualAxisChart
              data={chartData}
              leftAxis={{
                key: 'battery',
                name: 'Battery %',
                color: '#22c55e',
                label: 'Battery %'
              }}
              rightAxis={{
                key: 'solar',
                name: 'Solar (×10W)',
                color: '#f59e0b',
                label: 'Solar Power (×10W)'
              }}
              title="Battery & Solar Power"
            />
          </CardContent>
        </Card>

        {/* Thermal System */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Thermal System</CardTitle>
          </CardHeader>
          <CardContent>
            <VisxMultiLineChart
              data={chartData}
              lines={[
                { key: 'coreTemp', name: 'Core', color: '#ef4444' },
                { key: 'solarTemp', name: 'Solar', color: '#f59e0b' },
                { key: 'batteryTemp', name: 'Battery', color: '#3b82f6' }
              ]}
              title="Temperature Monitoring"
              yAxisLabel="Temperature (°C)"
            />
          </CardContent>
        </Card>

        {/* Communications */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Communications</CardTitle>
          </CardHeader>
          <CardContent>
            <VisxDualAxisChart
              data={chartData}
              leftAxis={{
                key: 'signal',
                name: 'Signal %',
                color: '#06b6d4',
                label: 'Signal Strength %'
              }}
              rightAxis={{
                key: 'packetLoss',
                name: 'Packet Loss (×10%)',
                color: '#ef4444',
                label: 'Packet Loss (×10%)'
              }}
              title="Signal & Packet Loss"
            />
          </CardContent>
        </Card>

        {/* Attitude */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Attitude Control</CardTitle>
          </CardHeader>
          <CardContent>
            <VisxMultiLineChart
              data={chartData}
              lines={[
                { key: 'roll', name: 'Roll', color: '#ef4444' },
                { key: 'pitch', name: 'Pitch', color: '#22c55e' },
                { key: 'yaw', name: 'Yaw', color: '#3b82f6' }
              ]}
              title="Attitude Angles"
              yAxisLabel="Angle (degrees)"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}; 