import React from 'react';
import { IconSatellite, IconEye, IconEyeOff, IconChevronDown } from '@tabler/icons-react';

export interface SatelliteDisplayConfig {
  maxListHeight: string;
  defaultAltitudeUnit: 'km' | 'm';
  showAltitudeDecimals: boolean;
  statusThresholds: {
    battery: number;
    signal: number;
  };
}

export interface SatelliteStatusConfig {
  inactive: string;
  critical: string;
  healthy: string;
  unknown: string;
}

export interface SatelliteSortConfig {
  defaultSortBy: 'name' | 'altitude' | 'status';
  defaultSortOrder: 'asc' | 'desc';
  sortOptions: Array<{
    value: 'name' | 'altitude' | 'status';
    label: string;
  }>;
}

export const satelliteDisplayConfig: SatelliteDisplayConfig = {
  maxListHeight: 'max-h-64',
  defaultAltitudeUnit: 'km',
  showAltitudeDecimals: true,
  statusThresholds: {
    battery: 20, // Below this is critical
    signal: 50   // Below this is critical
  }
};

export const satelliteStatusColors: SatelliteStatusConfig = {
  inactive: 'bg-gray-500',
  critical: 'bg-red-500',
  healthy: 'bg-primary',
  unknown: 'bg-yellow-500'
};

export const satelliteSortConfig: SatelliteSortConfig = {
  defaultSortBy: 'name',
  defaultSortOrder: 'asc',
  sortOptions: [
    { value: 'name', label: 'Name' },
    { value: 'altitude', label: 'Altitude' },
    { value: 'status', label: 'Status' }
  ]
};

export const satelliteIcons = {
  main: IconSatellite,
  visible: IconEye,
  hidden: IconEyeOff,
  dropdown: IconChevronDown
};

export const satelliteStyles = {
  trigger: {
    base: "font-mono text-xs h-8 px-3 min-w-[160px] justify-between border-text-active text-text-active hover:bg-text-active hover:text-black",
    following: "border-primary text-primary hover:bg-primary hover:text-primary-foreground"
  },
  popover: {
    container: "w-80 p-2 bg-card",
    header: "px-2 py-1 text-xs font-mono text-muted-foreground uppercase tracking-wider border-b border-border mb-2",
    list: "space-y-1"
  },
  item: {
    base: "p-2 rounded border transition-all duration-200",
    selected: "border-primary bg-primary/10",
    unselected: "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50",
    hidden: "opacity-50"
  },
  status: {
    indicator: "w-2 h-2 rounded-full",
    badge: "border-border text-foreground font-mono text-xs px-1 py-0"
  },
  visibility: {
    button: "h-5 w-5 p-0 hover:bg-primary/20",
    icon: "h-3 w-3"
  }
};

export const formatAltitude = (altitude: number, showDecimals = true): string => {
  if (showDecimals && altitude < 1000) {
    return `${altitude.toFixed(1)}km`;
  }
  return `${altitude.toFixed(0)}km`;
};

export const getStatusTooltip = (
  isActive: boolean, 
  batteryLevel: number, 
  signalLevel: number
): string => {
  if (!isActive) return 'Satellite is inactive';
  
  const issues: string[] = [];
  if (batteryLevel < satelliteDisplayConfig.statusThresholds.battery) {
    issues.push(`Low battery (${batteryLevel}%)`);
  }
  if (signalLevel < satelliteDisplayConfig.statusThresholds.signal) {
    issues.push(`Weak signal (${signalLevel}%)`);
  }
  
  if (issues.length > 0) {
    return `Critical: ${issues.join(', ')}`;
  }
  
  return 'Satellite is healthy';
}; 