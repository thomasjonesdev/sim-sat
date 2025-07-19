import React from 'react';
import type { SatelliteData, TLEItem } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { IconChevronDown, IconEye, IconEyeOff, IconSatellite } from '@tabler/icons-react';

interface SatelliteSelectorProps {
  tleItems: TLEItem[];
  satellites: Map<string, SatelliteData>; // For telemetry data
  selectedSatellite: string | null;
  onSelect: (name: string) => void;
  onToggleVisibility: (name: string, visible: boolean) => void;
  following: boolean;
}

export const SatelliteSelector: React.FC<SatelliteSelectorProps> = ({
  tleItems,
  satellites,
  selectedSatellite,
  onSelect,
  onToggleVisibility,
  following
}) => {
  const getStatusColor = (tleItem: TLEItem) => {
    const satelliteData = satellites.get(tleItem.name);
    if (!satelliteData?.active) return 'bg-gray-500';
    
    // Check for critical conditions with null safety
    const battery = satelliteData.telemetry?.power?.battery ?? 100;
    const signal = satelliteData.telemetry?.communications?.signal ?? 100;
    
    if (battery < 20 || signal < 50) return 'bg-red-500';
    return 'bg-primary';
  };

  const selectedTleItem = tleItems.find(item => item.name === selectedSatellite);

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
              {selectedTleItem ? selectedTleItem.name : 'Select Satellite'}
            </span>
          </div>
          <IconChevronDown size={14} />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2 bg-card" align="start">
        <div className="space-y-1">
          <div className="px-2 py-1 text-xs font-mono text-muted-foreground uppercase tracking-wider border-b border-border mb-2">
            Active Satellites ({tleItems.length})
          </div>
          
          <div className="max-h-64 overflow-y-auto space-y-1">
            {tleItems.map((tleItem) => {
              const satelliteData = satellites.get(tleItem.name);
              return (
                <div 
                  key={tleItem.id}
                  className={`p-2 rounded border transition-all duration-200 ${
                    tleItem.name === selectedSatellite 
                      ? 'border-primary bg-primary/10' 
                      : 'border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50'
                  } ${satelliteData?.visible === false ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <div 
                      className="flex items-center space-x-2 cursor-pointer flex-1"
                      onClick={() => onSelect(tleItem.name)}
                    >
                      <span 
                        className={`w-2 h-2 rounded-full ${getStatusColor(tleItem)}`}
                        style={{ backgroundColor: tleItem.color }}
                      ></span>
                      <span className="text-foreground font-mono text-xs">
                        {tleItem.name}
                        {tleItem.name === selectedSatellite && (
                          <span className="ml-2 text-primary">➤</span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="border-border text-foreground font-mono text-xs px-1 py-0">
                        {satelliteData ? 
                          ((satelliteData.position?.alt ?? 0) * EARTH_RADIUS_KM).toFixed(0) + 'km' :
                          tleItem.category || 'N/A'
                        }
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 w-5 p-0 hover:bg-primary/20"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleVisibility(tleItem.name, !(satelliteData?.visible ?? true));
                        }}
                        title={satelliteData?.visible !== false ? 'Hide satellite' : 'Show satellite'}
                      >
                        {satelliteData?.visible !== false ? (
                          <IconEye className="h-3 w-3" />
                        ) : (
                          <IconEyeOff className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}; 