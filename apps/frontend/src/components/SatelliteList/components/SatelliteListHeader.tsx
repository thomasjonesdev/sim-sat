import React from 'react';
import { CardHeader, CardTitle } from '@/components/ui/card';
import { defaultSatelliteListConfig, formatSatelliteCount } from '../config/satelliteListConfig';

interface SatelliteListHeaderProps {
  selectedSatellite?: string | null;
  visibleCount: number;
  totalCount: number;
  showStats?: boolean;
  title?: string;
  className?: string;
}

export const SatelliteListHeader: React.FC<SatelliteListHeaderProps> = ({
  selectedSatellite,
  visibleCount,
  totalCount,
  showStats = false,
  title = 'SATELLITE FLEET',
  className = ''
}) => {
  const config = defaultSatelliteListConfig;

  return (
    <CardHeader className={`${config.styling.card.header} ${className}`}>
      <CardTitle className={config.styling.card.title}>
        <span className={config.styling.indicator.pulse}></span>
        {title}
        {showStats && (
          <span className="ml-2 text-xs text-muted-foreground font-normal">
            ({formatSatelliteCount(visibleCount, totalCount)})
          </span>
        )}
      </CardTitle>
      {selectedSatellite && (
        <div className={config.styling.card.selectedInfo}>
          SELECTED: {selectedSatellite}
        </div>
      )}
    </CardHeader>
  );
}; 