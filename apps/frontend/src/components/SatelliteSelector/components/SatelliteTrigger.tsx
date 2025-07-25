import React from 'react';
import { Button } from '@/components/ui/button';
import { PopoverTrigger } from '@/components/ui/popover';
import type { ProcessedSatelliteItem } from '../hooks/useSatelliteList';
import { satelliteStyles, satelliteIcons } from '../config/satelliteConfig';

interface SatelliteTriggerProps {
  selectedSatellite: ProcessedSatelliteItem | null;
  following: boolean;
  placeholder?: string;
  variant?: 'default' | 'following';
  className?: string;
}

export const SatelliteTrigger: React.FC<SatelliteTriggerProps> = ({
  selectedSatellite,
  following,
  placeholder = 'Select Satellite',
  variant = 'default',
  className = ''
}) => {
  const SatelliteIcon = satelliteIcons.main;
  const ChevronIcon = satelliteIcons.dropdown;

  const getDisplayText = () => {
    const prefix = following ? 'Following ' : '';
    const satelliteName = selectedSatellite ? selectedSatellite.displayName : placeholder;
    return `${prefix}${satelliteName}`;
  };

  const getTriggerClassName = () => {
    const baseClass = satelliteStyles.trigger.base;
    const variantClass = variant === 'following' || following 
      ? satelliteStyles.trigger.following 
      : '';
    
    return `${baseClass} ${variantClass} ${className}`;
  };

  return (
    <PopoverTrigger asChild>
      <Button 
        variant="outline" 
        className={getTriggerClassName()}
      >
        <div className="flex items-center space-x-2">
          <SatelliteIcon size={14} />
          <span>
            {getDisplayText()}
          </span>
        </div>
        <ChevronIcon size={14} />
      </Button>
    </PopoverTrigger>
  );
}; 