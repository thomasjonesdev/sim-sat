import React from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface TelemetryPanelProps {
  satellite: SatelliteData | null;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({ satellite }) => {
  if (!satellite) {
    return (
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-primary font-mono text-sm uppercase tracking-wider flex items-center">
            <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
            🛰️ LIVE TELEMETRY
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground font-mono text-sm">No satellite selected</div>
        </CardContent>
      </Card>
    );
  }

  // Safe number formatting with fallbacks
  const safeFixed = (value: number | undefined | null, digits: number = 2): string => {
    return (value ?? 0).toFixed(digits);
  };

  const getStatusColor = (value: number, good: number, warning: number) => {
    if (value >= good) return 'text-primary border-primary';
    if (value >= warning) return 'text-yellow-400 border-yellow-400';
    return 'text-destructive border-destructive';
  };

  const getBatteryColor = (battery: number) => getStatusColor(battery, 50, 20);
  const getSignalColor = (signal: number) => getStatusColor(signal, 80, 50);

  return (
    <div className="space-y-4">
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-primary font-mono text-sm uppercase tracking-wider flex items-center">
            <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
            🛰️ LIVE TELEMETRY
          </CardTitle>
        </CardHeader>
      </Card>
      
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Orbital Parameters
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Latitude</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.position?.lat, 4)}°
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Longitude</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.position?.lng, 4)}°
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Altitude</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed((satellite.position?.alt ?? 0) * EARTH_RADIUS_KM, 1)} km
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Velocity</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed((satellite.velocity?.magnitude ?? 0) * 3.6, 2)} km/h
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Period</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(90 + Math.random() * 10, 1)} min
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Attitude Control
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Roll</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.attitude?.roll)}°
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Pitch</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.attitude?.pitch)}°
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Yaw</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.attitude?.yaw)}°
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Angular Rate</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.attitude?.rate, 3)}°/s
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Power Systems
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Battery Level</span>
            <Badge variant="outline" className={`font-mono ${getBatteryColor(satellite.telemetry?.power?.battery ?? 0)}`}>
              {safeFixed(satellite.telemetry?.power?.battery, 1)}%
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Solar Array</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.power?.solar, 1)}W
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Bus Voltage</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.power?.voltage, 1)}V
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Power Draw</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.power?.draw, 0)}W
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Thermal
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Core Temp</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.thermal?.core, 1)}°C
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Solar Panels</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.thermal?.solar, 1)}°C
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Battery</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.thermal?.battery, 1)}°C
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-foreground font-mono text-xs uppercase tracking-wider">
            Communications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Signal Strength</span>
            <Badge variant="outline" className={`font-mono ${getSignalColor(satellite.telemetry?.communications?.signal ?? 0)}`}>
              {safeFixed(satellite.telemetry?.communications?.signal, 1)}%
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Data Rate</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.communications?.dataRate, 0)} bps
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-mono text-xs">Packet Loss</span>
            <Badge variant="outline" className="border-border text-foreground font-mono">
              {safeFixed(satellite.telemetry?.communications?.packetLoss, 2)}%
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 