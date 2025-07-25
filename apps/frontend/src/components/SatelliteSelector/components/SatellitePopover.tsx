import React from 'react';
import { PopoverContent } from '@/components/ui/popover';
import { SatelliteItem } from './SatelliteItem';
import type { ProcessedSatelliteItem } from '../hooks/useSatelliteList';
import type { SatelliteStatusInfo } from '../hooks/useSatelliteStatus';
import { satelliteStyles, satelliteDisplayConfig } from '../config/satelliteConfig';

interface SatellitePopoverProps {
  satellites: ProcessedSatelliteItem[];
  getStatusInfo: (item: ProcessedSatelliteItem) => SatelliteStatusInfo;
  onSelect: (name: string) => void;
  onToggleVisibility: (name: string, currentVisibility: boolean) => void;
  showVisibilityControls?: boolean;
  align?: 'start' | 'center' | 'end';
  className?: string;
}

export const SatellitePopover: React.FC<SatellitePopoverProps> = ({
  satellites,
  getStatusInfo,
  onSelect,
  onToggleVisibility,
  showVisibilityControls = true,
  align = 'start',
  className = ''
}) => {
  const headerText = `Active Satellites (${satellites.length})`;

  return (
    <PopoverContent 
      className={`${satelliteStyles.popover.container} ${className}`} 
      align={align}
    >
      <div className={satelliteStyles.popover.list}>
        {/* Header */}
        <div className={satelliteStyles.popover.header}>
          {headerText}
        </div>
        
        {/* Satellite List */}
        <div className={`${satelliteDisplayConfig.maxListHeight} overflow-y-auto space-y-1`}>
          {satellites.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground font-mono text-xs">
              No satellites available
            </div>
          ) : (
            satellites.map((item) => (
              <SatelliteItem
                key={item.tleItem.id}
                item={item}
                statusInfo={getStatusInfo(item)}
                onSelect={onSelect}
                onToggleVisibility={onToggleVisibility}
                showVisibilityControl={showVisibilityControls}
              />
            ))
          )}
        </div>
      </div>
    </PopoverContent>
  );
}; 