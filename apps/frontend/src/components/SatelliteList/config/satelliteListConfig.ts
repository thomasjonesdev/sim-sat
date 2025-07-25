import React from 'react';
import { IconEye, IconEyeOff, IconSatellite } from '@tabler/icons-react';

export interface SatelliteListConfig {
  styling: {
    card: {
      container: string;
      header: string;
      title: string;
      selectedInfo: string;
      content: string;
    };
    item: {
      base: string;
      selected: string;
      unselected: string;
      hidden: string;
      clickable: string;
    };
    indicator: {
      color: string;
      selection: string;
      pulse: string;
    };
    badge: {
      altitude: string;
    };
    button: {
      visibility: string;
    };
  };
  icons: {
    satellite: React.ComponentType<any>;
    visible: React.ComponentType<any>;
    hidden: React.ComponentType<any>;
  };
  animations: {
    pulse: string;
    transition: string;
  };
}

export const defaultSatelliteListConfig: SatelliteListConfig = {
  styling: {
    card: {
      container: 'bg-card border-border',
      header: 'pb-3',
      title: 'text-primary font-mono text-sm uppercase tracking-wider flex items-center',
      selectedInfo: 'text-xs text-primary font-mono mt-1',
      content: 'space-y-2'
    },
    item: {
      base: 'p-3 rounded border transition-all duration-200',
      selected: 'border-primary bg-primary/10 shadow-lg shadow-primary/20',
      unselected: 'border-border bg-muted/50 hover:border-primary/50 hover:bg-muted/70',
      hidden: 'opacity-50',
      clickable: 'cursor-pointer flex-1'
    },
    indicator: {
      color: 'w-3 h-3 rounded-full border border-border/30 flex-shrink-0',
      selection: 'ml-2 text-primary',
      pulse: 'w-2 h-2 bg-primary rounded-full mr-2 animate-pulse'
    },
    badge: {
      altitude: 'border-border text-foreground font-mono text-xs'
    },
    button: {
      visibility: 'h-6 w-6 p-0 hover:bg-primary/20'
    }
  },
  icons: {
    satellite: IconSatellite,
    visible: IconEye,
    hidden: IconEyeOff
  },
  animations: {
    pulse: 'animate-pulse',
    transition: 'transition-all duration-200'
  }
};

export const getItemClassName = (
  isSelected: boolean, 
  isVisible: boolean, 
  config = defaultSatelliteListConfig
): string => {
  const { base, selected, unselected, hidden } = config.styling.item;
  
  let className = base;
  className += isSelected ? ` ${selected}` : ` ${unselected}`;
  if (!isVisible) className += ` ${hidden}`;
  
  return className;
};

export const getVisibilityButtonTitle = (isVisible: boolean): string => {
  return isVisible ? 'Hide satellite' : 'Show satellite';
};

export const formatSatelliteCount = (visible: number, total: number): string => {
  if (visible === total) {
    return `${total} satellite${total !== 1 ? 's' : ''}`;
  }
  return `${visible}/${total} visible`;
}; 