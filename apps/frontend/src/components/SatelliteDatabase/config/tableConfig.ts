import React from 'react';
import {
  IconSearch,
  IconFilter,
  IconArrowUp,
  IconArrowDown,
  IconChevronsDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconEye,
  IconEyeOff,
  IconCalendar,
  IconGlobe,
  IconFocus,
  IconSatellite
} from '@tabler/icons-react';

export interface TableConfig {
  pagination: {
    defaultPageSize: number;
    pageSizeOptions: number[];
  };
  styling: {
    table: {
      container: string;
      header: string;
      body: string;
      row: {
        base: string;
        selected: string;
        hover: string;
      };
      cell: {
        base: string;
        header: string;
      };
    };
    controls: {
      searchInput: string;
      filterButton: string;
      pagination: string;
    };
  };
  icons: {
    search: React.ComponentType<any>;
    filter: React.ComponentType<any>;
    sortAsc: React.ComponentType<any>;
    sortDesc: React.ComponentType<any>;
    sortNone: React.ComponentType<any>;
    paginationFirst: React.ComponentType<any>;
    paginationPrev: React.ComponentType<any>;
    paginationNext: React.ComponentType<any>;
    paginationLast: React.ComponentType<any>;
    eye: React.ComponentType<any>;
    eyeOff: React.ComponentType<any>;
    calendar: React.ComponentType<any>;
    globe: React.ComponentType<any>;
    focus: React.ComponentType<any>;
    satellite: React.ComponentType<any>;
  };
}

export interface CategoryColorConfig {
  [key: string]: string;
}

export interface ColumnSizeConfig {
  active: number;
  name: number;
  category: number;
  country: number;
  launchDate: number;
  period: number;
  inclination: number;
  apogee: number;
  perigee: number;
  lastUpdated: number;
  actions: number;
}

export const defaultTableConfig: TableConfig = {
  pagination: {
    defaultPageSize: 50,
    pageSizeOptions: [25, 50, 100, 200]
  },
  styling: {
    table: {
      container: 'border border-border rounded-md w-full',
      header: 'bg-muted border-b border-border',
      body: 'bg-background',
      row: {
        base: 'flex w-full border-b border-border hover:bg-muted/50',
        selected: 'bg-primary/10',
        hover: 'hover:bg-muted/50'
      },
      cell: {
        base: 'px-3 py-3 text-sm border-r border-border last:border-r-0 flex items-center flex-1',
        header: 'px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider border-r border-border last:border-r-0 flex items-center gap-2 flex-1'
      }
    },
    controls: {
      searchInput: 'w-full pl-10 pr-3 py-2 border border-border rounded-md bg-muted text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary',
      filterButton: 'flex items-center gap-2',
      pagination: 'flex items-center justify-between'
    }
  },
  icons: {
    search: IconSearch,
    filter: IconFilter,
    sortAsc: IconArrowUp,
    sortDesc: IconArrowDown,
    sortNone: IconChevronsDown,
    paginationFirst: IconChevronsLeft,
    paginationPrev: IconChevronLeft,
    paginationNext: IconChevronRight,
    paginationLast: IconChevronsRight,
    eye: IconEye,
    eyeOff: IconEyeOff,
    calendar: IconCalendar,
    globe: IconGlobe,
    focus: IconFocus,
    satellite: IconSatellite
  }
};

export const categoryColors: CategoryColorConfig = {
  'communications': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
  'stations': 'bg-green-500/20 text-green-400 border-green-500/50',
  'weather': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
  'navigation': 'bg-purple-500/20 text-purple-400 border-purple-500/50',
  'science': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
  'earth-observation': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
  'debris': 'bg-red-500/20 text-red-400 border-red-500/50',
  'rocket-bodies': 'bg-orange-500/20 text-orange-400 border-orange-500/50',
  'cubesats': 'bg-pink-500/20 text-pink-400 border-pink-500/50',
  'other': 'bg-gray-500/20 text-gray-400 border-gray-500/50'
};

export const defaultColumnSizes: ColumnSizeConfig = {
  active: 80,
  name: 250,
  category: 120,
  country: 100,
  launchDate: 100,
  period: 80,
  inclination: 90,
  apogee: 80,
  perigee: 80,
  lastUpdated: 120,
  actions: 120
};

export const getLastUpdatedColor = (lastUpdated?: number): string => {
  if (!lastUpdated) return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
  
  const ageMs = Date.now() - lastUpdated;
  const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));
  
  if (ageDays <= 3) return 'bg-green-500/20 text-green-400 border-green-500/50';
  if (ageDays <= 7) return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
  return 'bg-red-500/20 text-red-400 border-red-500/50';
};

export const formatLastUpdatedDays = (lastUpdated?: number): string => {
  if (!lastUpdated) return 'N/A';
  
  const ageMs = Date.now() - lastUpdated;
  const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));
  
  return `${ageDays}d`;
}; 