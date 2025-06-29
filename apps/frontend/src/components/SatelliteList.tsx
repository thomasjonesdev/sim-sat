import React from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface SatelliteListProps {
  satellites: Map<string, SatelliteData>;
  selectedSatellite: string | null;
  onSelect: (name: string) => void;
}

export const SatelliteList: React.FC<SatelliteListProps> = ({
  satellites,
  selectedSatellite,
  onSelect
}) => {
  const satelliteArray = Array.from(satellites.values()).filter(sat => sat && sat.name);

  const getStatusColor = (satellite: SatelliteData) => {
    if (!satellite.active) return 'bg-gray-500';
    
    // Check for critical conditions with null safety
    const battery = satellite.telemetry?.power?.battery ?? 100;
    const signal = satellite.telemetry?.communications?.signal ?? 100;
    
    if (battery < 20 || signal < 50) return 'bg-red-500';
    return 'bg-primary';
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-primary font-mono text-sm uppercase tracking-wider flex items-center">
          <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
          SATELLITE FLEET
        </CardTitle>
        {selectedSatellite && (
          <div className="text-xs text-primary font-mono mt-1">
            SELECTED: {selectedSatellite}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {satelliteArray.map((satellite) => (
          <div 
            key={satellite.name}
            className={`p-3 rounded border cursor-pointer transition-all duration-200 ${
              satellite.name === selectedSatellite 
                ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20' 
                : 'border-border bg-muted/50 hover:border-primary/50 hover:bg-muted/70'
            }`}
            onClick={() => onSelect(satellite.name)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className={`w-2 h-2 rounded-full ${getStatusColor(satellite)}`}></span>
                <span className="text-foreground font-mono text-sm">
                  {satellite.name}
                  {satellite.name === selectedSatellite && (
                    <span className="ml-2 text-primary animate-pulse">➤</span>
                  )}
                </span>
              </div>
              <Badge variant="outline" className="border-border text-foreground font-mono text-xs">
                {((satellite.position?.alt ?? 0) * EARTH_RADIUS_KM).toFixed(0)}km
              </Badge>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}; 