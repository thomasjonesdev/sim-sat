import React from 'react';
import type { CellContext } from '@tanstack/react-table';
import type { EnhancedTLEItem } from '@sim-sat/shared';
import { Badge } from '@/components/ui/badge';
import { categoryColors, getLastUpdatedColor, formatLastUpdatedDays, defaultTableConfig } from '../config/tableConfig';

// Helper type for cell components
type CellProps = CellContext<EnhancedTLEItem, any>;

export const SatelliteNameCell: React.FC<CellProps> = ({ getValue, row }) => {
  const name = getValue();
  const satellite = row.original;
  
  return (
    <div className="flex items-center space-x-2">
      <span 
        className="w-3 h-3 rounded-full border border-border/30 flex-shrink-0"
        style={{ backgroundColor: satellite.color }}
        title={`Satellite color: ${satellite.color}`}
      />
      <div className="space-y-1">
        <div className="font-mono text-sm font-medium text-foreground">
          {name}
        </div>
        {satellite.noradId && (
          <div className="text-xs text-muted-foreground">
            NORAD: {satellite.noradId}
          </div>
        )}
      </div>
    </div>
  );
};

export const CategoryCell: React.FC<CellProps> = ({ getValue }) => {
  const category = getValue();
  const colorClass = categoryColors[category || 'other'];
  
  return (
    <Badge 
      variant="outline" 
      className={`text-xs font-mono ${colorClass}`}
    >
      {category || 'other'}
    </Badge>
  );
};

export const CountryCell: React.FC<CellProps> = ({ getValue }) => {
  const country = getValue();
  
  return (
    <div className="text-xs font-mono text-muted-foreground">
      {country || 'N/A'}
    </div>
  );
};

export const LaunchDateCell: React.FC<CellProps> = ({ getValue }) => {
  const date = getValue();
  const CalendarIcon = defaultTableConfig.icons.calendar;
  
  if (!date) {
    return <span className="text-muted-foreground">N/A</span>;
  }
  
  try {
    const formatted = new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    });
    
    return (
      <div className="flex items-center gap-1 text-xs">
        <CalendarIcon className="w-3 h-3 text-muted-foreground" />
        <span>{formatted}</span>
      </div>
    );
  } catch {
    return (
      <span className="text-xs text-muted-foreground">{date}</span>
    );
  }
};

export const PeriodCell: React.FC<CellProps> = ({ getValue }) => {
  const period = getValue();
  
  if (!period) {
    return <span className="text-muted-foreground">N/A</span>;
  }
  
  return (
    <div className="text-xs font-mono">
      {period.toFixed(1)}m
    </div>
  );
};

export const InclinationCell: React.FC<CellProps> = ({ getValue }) => {
  const inclination = getValue();
  const GlobeIcon = defaultTableConfig.icons.globe;
  
  if (inclination === undefined) {
    return <span className="text-muted-foreground">N/A</span>;
  }
  
  return (
    <div className="flex items-center gap-1 text-xs font-mono">
      <GlobeIcon className="w-3 h-3 text-muted-foreground" />
      {inclination.toFixed(1)}°
    </div>
  );
};

export const ApogeeCell: React.FC<CellProps> = ({ getValue }) => {
  const apogee = getValue();
  
  if (!apogee) {
    return <span className="text-muted-foreground">N/A</span>;
  }
  
  return (
    <div className="text-xs font-mono">
      {apogee.toLocaleString()}km
    </div>
  );
};

export const PerigeeCell: React.FC<CellProps> = ({ getValue }) => {
  const perigee = getValue();
  
  if (!perigee) {
    return <span className="text-muted-foreground">N/A</span>;
  }
  
  return (
    <div className="text-xs font-mono">
      {perigee.toLocaleString()}km
    </div>
  );
};

export const LastUpdatedCell: React.FC<CellProps> = ({ getValue }) => {
  const lastUpdated = getValue();
  const colorClass = getLastUpdatedColor(lastUpdated);
  const displayText = formatLastUpdatedDays(lastUpdated);
  
  return (
    <Badge 
      variant="outline" 
      className={`text-xs font-mono ${colorClass}`}
    >
      {displayText}
    </Badge>
  );
}; 