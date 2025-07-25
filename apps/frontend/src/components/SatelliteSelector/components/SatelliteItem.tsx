import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ProcessedSatelliteItem } from '../hooks/useSatelliteList';
import type { SatelliteStatusInfo } from '../hooks/useSatelliteStatus';
import { satelliteStyles, satelliteIcons, getStatusTooltip } from '../config/satelliteConfig';

interface SatelliteItemProps {
  item: ProcessedSatelliteItem;
  statusInfo: SatelliteStatusInfo;
  onSelect: (name: string) => void;
  onToggleVisibility: (name: string, currentVisibility: boolean) => void;
  showVisibilityControl?: boolean;
  className?: string;
}

export const SatelliteItem: React.FC<SatelliteItemProps> = ({
  item,
  statusInfo,
  onSelect,
  onToggleVisibility,
  showVisibilityControl = true,
  className = ''
}) => {
  const VisibleIcon = satelliteIcons.visible;
  const HiddenIcon = satelliteIcons.hidden;

  const handleSelect = () => {
    onSelect(item.tleItem.name);
  };

  const handleVisibilityToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleVisibility(item.tleItem.name, item.isVisible);
  };

  const getItemClassName = () => {
    const baseClass = satelliteStyles.item.base;
    const selectionClass = item.isSelected 
      ? satelliteStyles.item.selected 
      : satelliteStyles.item.unselected;
    const visibilityClass = !item.isVisible ? satelliteStyles.item.hidden : '';
    
    return `${baseClass} ${selectionClass} ${visibilityClass} ${className}`;
  };

  const statusTooltip = getStatusTooltip(
    statusInfo.isActive,
    statusInfo.batteryLevel,
    statusInfo.signalLevel
  );

  return (
    <div className={getItemClassName()}>
      <div className="flex items-center justify-between">
        <div 
          className="flex items-center space-x-2 cursor-pointer flex-1"
          onClick={handleSelect}
        >
          <span 
            className={`${satelliteStyles.status.indicator} ${statusInfo.statusColor}`}
            style={{ backgroundColor: item.tleItem.color }}
            title={statusTooltip}
          ></span>
          <span className="text-foreground font-mono text-xs">
            {item.displayName}
            {item.isSelected && (
              <span className="ml-2 text-primary">➤</span>
            )}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Badge 
            variant="outline" 
            className={satelliteStyles.status.badge}
            title={`Altitude: ${item.altitude}`}
          >
            {item.altitude}
          </Badge>
          {showVisibilityControl && (
            <Button
              variant="ghost"
              size="sm"
              className={satelliteStyles.visibility.button}
              onClick={handleVisibilityToggle}
              title={item.isVisible ? 'Hide satellite' : 'Show satellite'}
            >
              {item.isVisible ? (
                <VisibleIcon className={satelliteStyles.visibility.icon} />
              ) : (
                <HiddenIcon className={satelliteStyles.visibility.icon} />
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}; 