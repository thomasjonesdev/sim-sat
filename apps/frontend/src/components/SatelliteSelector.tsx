import React from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { IconChevronDown, IconEye, IconEyeOff, IconSatellite } from '@tabler/icons-react';

interface SatelliteSelectorProps {
  satellites: Map<string, SatelliteData>;
  selectedSatellite: string | null;
  onSelect: (name: string) => void;
  onToggleVisibility: (name: string, visible: boolean) => void;
  following: boolean;
}

export const SatelliteSelector: React.FC<SatelliteSelectorProps> = ({
  satellites,
  selectedSatellite,
  onSelect,
  onToggleVisibility,
  following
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

  const selectedSatelliteData = selectedSatellite ? satellites.get(selectedSatellite) : null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          variant="outline" 
          className="font-mono text-xs h-8 px-3 min-w-[160px] justify-between border-text-active text-text-active hover:bg-text-active hover:text-black"
        >
          <div className="flex items-center space-x-2">
            <IconSatellite size={14} />
            <span>
              {following ? 'Following ' : ''}
              {selectedSatelliteData ? selectedSatelliteData.name : 'Select Satellite'}
            </span>
          </div>
          <IconChevronDown size={14} />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2 bg-card" align="start">
        <div className="space-y-1">
          <div className="px-2 py-1 text-xs font-mono text-muted-foreground uppercase tracking-wider border-b border-border mb-2">
            Satellite Fleet ({satelliteArray.length})
          </div>
          
          <div className="max-h-64 overflow-y-auto space-y-1">
            {satelliteArray.map((satellite) => (
              <div 
                key={satellite.name}
                className={`p-2 rounded border transition-all duration-200 ${
                  satellite.name === selectedSatellite 
                    ? 'border-primary bg-primary/10' 
                    : 'border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50'
                } ${satellite.visible === false ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <div 
                    className="flex items-center space-x-2 cursor-pointer flex-1"
                    onClick={() => onSelect(satellite.name)}
                  >
                    <span className={`w-2 h-2 rounded-full ${getStatusColor(satellite)}`}></span>
                    <span className="text-foreground font-mono text-xs">
                      {satellite.name}
                      {satellite.name === selectedSatellite && (
                        <span className="ml-2 text-primary">➤</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="border-border text-foreground font-mono text-xs px-1 py-0">
                      {((satellite.position?.alt ?? 0) * EARTH_RADIUS_KM).toFixed(0)}km
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-5 w-5 p-0 hover:bg-primary/20"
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
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}; 