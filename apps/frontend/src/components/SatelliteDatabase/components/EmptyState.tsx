import React from 'react';
import { Button } from '@/components/ui/button';
import { defaultTableConfig } from '../config/tableConfig';

interface EmptyStateProps {
  onClearFilters?: () => void;
  message?: string;
  showClearButton?: boolean;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  onClearFilters,
  message = 'No satellites found matching your criteria',
  showClearButton = true,
  className = ''
}) => {
  const SatelliteIcon = defaultTableConfig.icons.satellite;

  return (
    <div className={`text-center py-8 text-muted-foreground ${className}`}>
      <SatelliteIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
      <p>{message}</p>
      {showClearButton && onClearFilters && (
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onClearFilters} 
          className="mt-2"
        >
          Clear filters
        </Button>
      )}
    </div>
  );
}; 