import React from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { Card, CardContent } from '@/components/ui/card';

// Custom hooks
import { useSatelliteListData } from './hooks/useSatelliteListData';
import { useSatelliteListActions } from './hooks/useSatelliteListActions';

// Components
import { SatelliteListHeader } from './components/SatelliteListHeader';
import { SatelliteListItem } from './components/SatelliteListItem';
import { EmptyListState } from './components/EmptyListState';

// Configuration
import { defaultSatelliteListConfig } from './config/satelliteListConfig';

interface SatelliteListProps {
  satellites: Map<string, SatelliteData>;
  selectedSatellite: string | null;
  onSelect: (name: string) => void;
  onToggleVisibility: (name: string, visible: boolean) => void;
  showStats?: boolean;
  showVisibilityControls?: boolean;
  showAltitude?: boolean;
  title?: string;
  sortBy?: 'name' | 'altitude' | 'visibility';
  sortOrder?: 'asc' | 'desc';
  className?: string;
}

const SatelliteListComponent: React.FC<SatelliteListProps> = ({
  satellites,
  selectedSatellite,
  onSelect,
  onToggleVisibility,
  showStats = false,
  showVisibilityControls = true,
  showAltitude = true,
  title = 'SATELLITE FLEET',
  sortBy = 'name',
  sortOrder = 'asc',
  className = ''
}) => {
  // Data processing
  const {
    processedSatellites,
    visibleCount,
    totalCount
  } = useSatelliteListData(satellites, selectedSatellite, {
    sortBy,
    sortOrder
  });

  // Actions handling
  const {
    handleSelect,
    handleToggleVisibility
  } = useSatelliteListActions({
    onSelect,
    onToggleVisibility
  });

  const config = defaultSatelliteListConfig;

  return (
    <Card className={`${config.styling.card.container} ${className}`}>
      <SatelliteListHeader
        selectedSatellite={selectedSatellite}
        visibleCount={visibleCount}
        totalCount={totalCount}
        showStats={showStats}
        title={title}
      />
      
      <CardContent className={config.styling.card.content}>
        {processedSatellites.length === 0 ? (
          <EmptyListState 
            message="No satellites available"
            showIcon={true}
          />
        ) : (
          processedSatellites.map((item) => (
            <SatelliteListItem
              key={item.name}
              item={item}
              onSelect={handleSelect}
              onToggleVisibility={handleToggleVisibility}
              showVisibilityControl={showVisibilityControls}
              showAltitude={showAltitude}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
};

// Memoize component to prevent unnecessary re-renders
export const SatelliteList = React.memo(SatelliteListComponent); 