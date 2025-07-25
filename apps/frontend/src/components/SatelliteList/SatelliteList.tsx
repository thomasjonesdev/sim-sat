import React from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { IconEye, IconEyeOff } from '@tabler/icons-react';

interface SatelliteListProps {
  satellites: Map<string, SatelliteData>;
  selectedSatellite: string | null;
  onSelect: (name: string) => void;
  onToggleVisibility: (name: string, visible: boolean) => void;
}

export const SatelliteList: React.FC<SatelliteListProps> = ({
  satellites,
  selectedSatellite,
  onSelect,
  onToggleVisibility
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
            className={`p-3 rounded border transition-all duration-200 ${
              satellite.name === selectedSatellite 
                ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20' 
                : 'border-border bg-muted/50 hover:border-primary/50 hover:bg-muted/70'
            } ${satellite.visible === false ? 'opacity-50' : ''}`}
          >
            <div className="flex items-center justify-between">
              <div 
                className="flex items-center space-x-2 cursor-pointer flex-1"
                onClick={() => onSelect(satellite.name)}
              >
                <span 
                  className="w-3 h-3 rounded-full border border-border/30 flex-shrink-0"
                  style={{ backgroundColor: satellite.color }}
                  title={`Satellite color: ${satellite.color}`}
                ></span>
                <span className="text-foreground font-mono text-sm">
                  {satellite.name}
                  {satellite.name === selectedSatellite && (
                    <span className="ml-2 text-primary animate-pulse">➤</span>
                  )}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="outline" className="border-border text-foreground font-mono text-xs">
                  {((satellite.position?.alt ?? 0) * EARTH_RADIUS_KM).toFixed(0)}km
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:bg-primary/20"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVisibility(satellite.name, !(satellite.visible ?? true));
                  }}
                  title={satellite.visible !== false ? 'Hide satellite' : 'Show satellite'}
                >
                  {satellite.visible !== false ? (
                    <IconEye className="h-3 w-3" />
                  ) : (
                    <IconEyeOff className="h-3 w-3" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}; 