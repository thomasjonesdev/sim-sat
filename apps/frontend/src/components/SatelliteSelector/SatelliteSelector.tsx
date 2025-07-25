import React from 'react';
import type { SatelliteData, TLEItem } from '@sim-sat/shared';
import { Popover } from '@/components/ui/popover';

// Custom hooks
import { useSatelliteStatus } from './hooks/useSatelliteStatus';
import { useSatelliteList } from './hooks/useSatelliteList';
import { useSatelliteActions } from './hooks/useSatelliteActions';

// Components
import { SatelliteTrigger } from './components/SatelliteTrigger';
import { SatellitePopover } from './components/SatellitePopover';

// Configuration
import { satelliteDisplayConfig } from './config/satelliteConfig';

interface SatelliteSelectorProps {
  tleItems: TLEItem[];
  satellites: Map<string, SatelliteData>;
  selectedSatellite: string | null;
  onSelect: (name: string) => void;
  onToggleVisibility: (name: string, visible: boolean) => void;
  following: boolean;
  showVisibilityControls?: boolean;
  placeholder?: string;
  className?: string;
}

const SatelliteSelectorComponent: React.FC<SatelliteSelectorProps> = ({
  tleItems,
  satellites,
  selectedSatellite,
  onSelect,
  onToggleVisibility,
  following,
  showVisibilityControls = true,
  placeholder = 'Select Satellite',
  className = ''
}) => {
  // Custom hooks for satellite management
  const { getSatelliteStatus } = useSatelliteStatus({
    batteryThreshold: satelliteDisplayConfig.statusThresholds.battery,
    signalThreshold: satelliteDisplayConfig.statusThresholds.signal
  });

  const {
    processedSatellites,
    selectedSatellite: selectedSatelliteItem
  } = useSatelliteList(tleItems, satellites, selectedSatellite);

  const {
    handleSatelliteSelect,
    handleVisibilityToggle
  } = useSatelliteActions(satellites, {
    onSelect,
    onToggleVisibility
  });

  // Helper function to get status info for a processed satellite item
  const getStatusInfo = (item: typeof processedSatellites[0]) => {
    return getSatelliteStatus(item.tleItem, item.satelliteData);
  };

  return (
    <div className={className}>
      <Popover>
        <SatelliteTrigger
          selectedSatellite={selectedSatelliteItem}
          following={following}
          placeholder={placeholder}
          variant={following ? 'following' : 'default'}
        />
        
        <SatellitePopover
          satellites={processedSatellites}
          getStatusInfo={getStatusInfo}
          onSelect={handleSatelliteSelect}
          onToggleVisibility={handleVisibilityToggle}
          showVisibilityControls={showVisibilityControls}
          align="start"
        />
      </Popover>
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export const SatelliteSelector = React.memo(SatelliteSelectorComponent); 