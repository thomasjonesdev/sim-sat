import React from 'react';
import { defaultSatelliteListConfig } from '../config/satelliteListConfig';

interface EmptyListStateProps {
  message?: string;
  showIcon?: boolean;
  className?: string;
}

export const EmptyListState: React.FC<EmptyListStateProps> = ({
  message = 'No satellites available',
  showIcon = true,
  className = ''
}) => {
  const config = defaultSatelliteListConfig;
  const SatelliteIcon = config.icons.satellite;

  return (
    <div className={`text-center py-6 text-muted-foreground ${className}`}>
      {showIcon && (
        <SatelliteIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
      )}
      <p className="text-sm">{message}</p>
    </div>
  );
}; 