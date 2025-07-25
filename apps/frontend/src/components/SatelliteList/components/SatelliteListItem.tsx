import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ProcessedSatelliteListItem } from '../hooks/useSatelliteListData';
import { 
  defaultSatelliteListConfig, 
  getItemClassName, 
  getVisibilityButtonTitle 
} from '../config/satelliteListConfig';

interface SatelliteListItemProps {
  item: ProcessedSatelliteListItem;
  onSelect: (name: string) => void;
  onToggleVisibility: (name: string, currentVisibility: boolean) => void;
  showVisibilityControl?: boolean;
  showAltitude?: boolean;
  className?: string;
}

export const SatelliteListItem: React.FC<SatelliteListItemProps> = ({
  item,
  onSelect,
  onToggleVisibility,
  showVisibilityControl = true,
  showAltitude = true,
  className = ''
}) => {
  const config = defaultSatelliteListConfig;
  const VisibleIcon = config.icons.visible;
  const HiddenIcon = config.icons.hidden;

  const handleSelect = () => {
    onSelect(item.name);
  };

  const handleVisibilityToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleVisibility(item.name, item.isVisible);
  };

  const itemClassName = getItemClassName(item.isSelected, item.isVisible, config);

  return (
    <div className={`${itemClassName} ${className}`}>
      <div className="flex items-center justify-between">
        <div 
          className={`flex items-center space-x-2 ${config.styling.item.clickable}`}
          onClick={handleSelect}
        >
          <span 
            className={config.styling.indicator.color}
            style={{ backgroundColor: item.colorIndicator }}
            title={`Satellite color: ${item.colorIndicator}`}
          />
          <span className="text-foreground font-mono text-sm">
            {item.name}
            {item.isSelected && (
              <span className={`${config.styling.indicator.selection} ${config.animations.pulse}`}>
                ➤
              </span>
            )}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          {showAltitude && (
            <Badge 
              variant="outline" 
              className={config.styling.badge.altitude}
            >
              {item.altitude}
            </Badge>
          )}
          
          {showVisibilityControl && (
            <Button
              variant="ghost"
              size="sm"
              className={config.styling.button.visibility}
              onClick={handleVisibilityToggle}
              title={getVisibilityButtonTitle(item.isVisible)}
            >
              {item.isVisible ? (
                <VisibleIcon className="h-3 w-3" />
              ) : (
                <HiddenIcon className="h-3 w-3" />
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}; 