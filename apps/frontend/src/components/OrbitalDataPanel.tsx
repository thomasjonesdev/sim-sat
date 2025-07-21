import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { FrequencyDisplay } from './FrequencyDisplay';
import { TLEManager } from './TLEManager';
import type { SatelliteData } from '@sim-sat/shared';
import { Socket } from 'socket.io-client';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';
import { 
  IconPlanet, 
  IconGlobe, 
  IconRotate,
  IconTarget
} from '@tabler/icons-react';

interface OrbitalDataPanelProps {
  satellite: SatelliteData | null;
  socket: Socket | null;
  frequencyData: { actualFreq: number; dataPoints: number; simTime: string };
  failures: Set<string>;
  onFailureToggle: (type: string) => void;
}

export const OrbitalDataPanel: React.FC<OrbitalDataPanelProps> = ({ 
  satellite, 
  socket, 
  frequencyData, 
  failures,
  onFailureToggle 
}) => {
  const safeFixed = (value: number | undefined | null, digits: number = 2): string => {
    return (value ?? 0).toFixed(digits);
  };

  const formatTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    const secs = Math.floor((minutes % 1) * 60);
    if (hours > 0) {
      return `${hours}h ${mins}m ${secs}s`;
    } else {
      return `${mins}m ${secs}s`;
    }
  };

  return (
    <div className="p-4 flex flex-col space-y-4">
      {/* Orbital Parameters */}
      {satellite?.orbitalParameters && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm font-normal uppercase tracking-wider flex items-center">
              <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
              <IconPlanet size={16} className="mr-2" />
              ORBITAL PARAMETERS
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <span className="text-muted-foreground font-mono">Inclination</span>
                <div className="text-foreground font-bold">
                  {safeFixed(satellite.orbitalParameters.inclination, 4)}°
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground font-mono">Eccentricity</span>
                <div className="text-foreground font-bold">
                  {safeFixed(satellite.orbitalParameters.eccentricity, 6)}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground font-mono">Period</span>
                <div className="text-foreground font-bold">
                  {formatTime(satellite.orbitalParameters.period)}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground font-mono">Mean Motion</span>
                <div className="text-foreground font-bold">
                  {safeFixed(satellite.orbitalParameters.meanMotion, 4)} rev/day
                </div>
              </div>
            </div>
            
            <Separator className="my-3" />
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <span className="text-muted-foreground font-mono">Perigee</span>
                <div className="text-foreground font-bold">
                  {safeFixed(satellite.orbitalParameters.perigee, 1)} km
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground font-mono">Apogee</span>
                <div className="text-foreground font-bold">
                  {safeFixed(satellite.orbitalParameters.apogee, 1)} km
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground font-mono">Semi-Major Axis</span>
                <div className="text-foreground font-bold">
                  {safeFixed(satellite.orbitalParameters.semiMajorAxis, 1)} km
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground font-mono">Right Ascension</span>
                <div className="text-foreground font-bold">
                  {safeFixed(satellite.orbitalParameters.rightAscension, 4)}°
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Anomaly Angles */}
      {satellite?.orbitalParameters && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-foreground font-mono font-normal text-xs uppercase tracking-wider flex items-center">
              <IconRotate size={14} className="mr-2" />
              ANOMALY ANGLES
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-mono text-xs">True Anomaly</span>
              <Badge variant="outline" className="border-primary text-primary font-mono text-xs">
                {safeFixed(satellite.orbitalParameters.trueAnomaly, 4)}°
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-mono text-xs">Eccentric Anomaly</span>
              <Badge variant="outline" className="border-border text-foreground font-mono text-xs">
                {safeFixed(satellite.orbitalParameters.eccentricAnomaly, 4)}°
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-mono text-xs">Mean Anomaly</span>
              <Badge variant="outline" className="border-border text-foreground font-mono text-xs">
                {safeFixed(satellite.orbitalParameters.meanAnomalyCurrent, 4)}°
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Position */}
      {satellite && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-foreground font-mono font-normal text-xs uppercase tracking-wider flex items-center">
              <IconGlobe size={14} className="mr-2" />
              CURRENT POSITION
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-mono text-xs">Latitude</span>
              <Badge variant="outline" className="border-border text-foreground font-mono text-xs">
                {safeFixed(satellite.position?.lat, 4)}°
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-mono text-xs">Longitude</span>
              <Badge variant="outline" className="border-border text-foreground font-mono text-xs">
                {safeFixed(satellite.position?.lng, 4)}°
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-mono text-xs">Altitude</span>
              <Badge variant="outline" className="border-border text-foreground font-mono text-xs">
                {safeFixed((satellite.position?.alt ?? 0) * EARTH_RADIUS_KM, 1)} km
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-mono text-xs">Velocity</span>
              <Badge variant="outline" className="border-border text-foreground font-mono text-xs">
                {safeFixed((satellite.velocity?.magnitude ?? 0) * 3.6, 2)} km/h
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Frequency */}
      {/* <FrequencyDisplay frequencyData={frequencyData} /> */}

      {/* TLE Manager */}
      {/* <TLEManager socket={socket} /> */}

      {/* System Failures */}
      <div className="mt-auto">
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-foreground font-mono font-normal text-xs uppercase tracking-wider flex items-center">
              <IconTarget size={14} className="mr-2" />
              SYSTEM FAILURES
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[
                { key: 'power', label: 'Power System', icon: '⚡' },
                { key: 'thermal', label: 'Thermal', icon: '🌡️' },
                { key: 'comm', label: 'Communications', icon: '📡' }
              ].map((failure) => (
                <button
                  key={failure.key}
                  onClick={() => onFailureToggle(failure.key)}
                  className={`w-full text-left px-3 py-2 rounded font-mono text-xs uppercase tracking-wider transition-colors flex items-center ${
                    failures.has(failure.key)
                      ? 'bg-destructive text-destructive-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <span className="mr-2">{failure.icon}</span>
                  {failure.label}
                  {failures.has(failure.key) && (
                    <span className="ml-auto text-xs">ACTIVE</span>
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}; 